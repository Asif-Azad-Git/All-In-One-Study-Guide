import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createNoteUploadUrl, deleteNoteFile, noteFilePath, validateUploadFile } from "@/lib/supabase/storage";
import { UPLOAD_TICKET_TTL_MS, createUploadTicket, readUploadTicket } from "@/lib/supabase/upload-ticket";
import { clientIp, isRateLimited } from "@/lib/supabase/rate-limit";
import { contentTypeFor } from "@/lib/notes/file-rules";

/**
 * POST /api/notes/upload-url { fileName, fileSize, fileType }
 * -> { uploadUrl, contentType, ticket }
 *
 * Step 1 of the fast upload: validate the file's metadata, reserve a note id
 * and hand back a one-time signed URL. The browser PUTs the file directly to
 * Supabase Storage (with progress) while the user is still filling the form.
 */
export async function POST(req: NextRequest) {
  if (isRateLimited(`upload-url:${clientIp(req)}`, 30, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const fileName = String(body?.fileName ?? "").trim().slice(0, 255);
  const size = Number(body?.fileSize);
  const type = String(body?.fileType ?? "");
  if (!fileName) return NextResponse.json({ error: "File name is required." }, { status: 400 });

  const err = validateUploadFile({ name: fileName, size, type });
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  try {
    const id = randomUUID();
    const path = noteFilePath(id, fileName);
    const contentType = contentTypeFor(fileName);
    const { signedUrl } = await createNoteUploadUrl(getSupabaseServerClient(), path);
    const ticket = createUploadTicket({
      id, path, fileName, size, contentType, exp: Date.now() + UPLOAD_TICKET_TTL_MS,
    });
    return NextResponse.json(
      { uploadUrl: signedUrl, contentType, ticket },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Could not prepare the upload. Please try again." }, { status: 500 });
  }
}

/**
 * DELETE /api/notes/upload-url { ticket }
 * Best-effort cleanup when the user removes / replaces a file they already
 * uploaded but never submitted. Only the holder of the ticket can do this.
 */
export async function DELETE(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const ticket = readUploadTicket(body?.ticket);
  if (!ticket) return NextResponse.json({ error: "Invalid upload ticket." }, { status: 400 });
  try {
    // Never delete a file that already belongs to a saved note.
    const supabase = getSupabaseServerClient();
    const { data } = await supabase.from("notes").select("id").eq("id", ticket.id).maybeSingle();
    if (!data) await deleteNoteFile(supabase, ticket.path);
  } catch {
    /* best effort */
  }
  return new NextResponse(null, { status: 204 });
}
