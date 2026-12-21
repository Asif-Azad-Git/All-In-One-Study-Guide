import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { randomUUID } from "node:crypto";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { deleteNoteFile, getNoteFileSize, uploadNoteFile, validateUploadFile } from "@/lib/supabase/storage";
import { hashPassword } from "@/lib/supabase/password";
import { NOTES_CACHE_TAG, insertNote, listPublicNotesCached, toPublicNote } from "@/lib/supabase/notes";
import { readUploadTicket } from "@/lib/supabase/upload-ticket";
import { clientIp, isRateLimited } from "@/lib/supabase/rate-limit";
import { MAX_FILE_SIZE_BYTES, fileKind, formatFileSize, isValidDriveLink, slugify } from "@/lib/notes/file-rules";
import type { NoteFileType } from "@/types/note";

// No `runtime` / `dynamic` segment config: next.config.ts enables
// `cacheComponents`, which rejects them. Route handlers using the
// request object are dynamic by default.

class BadRequest extends Error {}

type Fields = { get(key: string): unknown };

function str(fields: Fields, key: string, max: number): string {
  const v = String(fields.get(key) ?? "").trim();
  if (v.length > max) throw new BadRequest(`${key} is too long (max ${max} chars).`);
  return v;
}
function required(value: string, label: string): string {
  if (!value) throw new BadRequest(`${label} is required.`);
  return value;
}
function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** GET /api/notes?department=CSE&semester=Fall%202026-27&courseCode=CSE%204211&limit=20 — public fields only. */
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams;
    const limit = Math.min(Math.max(Math.trunc(Number(q.get("limit")) || 20), 1), 50);
    const notes = await listPublicNotesCached({
      department: q.get("department") || undefined,
      semester: q.get("semester") || undefined,
      courseCode: q.get("courseCode") || undefined,
      limit,
    });
    return NextResponse.json(
      { notes },
      // Let the browser / CDN reuse the feed briefly and revalidate in the background.
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=30, stale-while-revalidate=300" } },
    );
  } catch {
    return bad("Could not load notes.", 500);
  }
}

/**
 * POST /api/notes
 *
 * Fast path (JSON): `{ ...fields, source: "file", uploadTicket }` — the file was
 * already PUT straight to Storage via /api/notes/upload-url, so this request
 * is tiny and only saves metadata.
 * Drive (JSON or multipart): `{ ...fields, source: "drive", driveUrl }`.
 * Fallback (multipart): `{ ...fields, source: "file", file }` — the file goes
 * through this server (used if the direct upload is blocked).
 *
 * The password (if any) is hashed here, never stored raw. Returns the public
 * note only — no password hash, no private file URL.
 */
export async function POST(req: NextRequest) {
  if (isRateLimited(`upload:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
    return bad("Too many uploads. Try again later.", 429);
  }
  const isJson = req.headers.get("content-type")?.includes("application/json");
  let uploadedPath: string | null = null; // only set when *this* request stored a file
  let ticketPath: string | null = null;

  try {
    let fields: Fields;
    if (isJson) {
      const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body || typeof body !== "object") return bad("Invalid request body.");
      fields = { get: (k) => body[k] };
    } else {
      fields = await req.formData();
    }

    const title = required(str(fields, "title", 200), "Title");
    const author = required(str(fields, "author", 100), "Author");
    const department = required(str(fields, "department", 100), "Department");
    const semester = required(str(fields, "semester", 100), "Semester");
    const courseCode = required(str(fields, "courseCode", 50), "Course code");
    const courseTitle = required(str(fields, "courseTitle", 200), "Course title");
    const content = required(str(fields, "content", 5000), "Summary");
    const tags = [...new Set(
      str(fields, "tags", 500).split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    )].slice(0, 10);
    const source = str(fields, "source", 10);
    const password = String(fields.get("password") ?? "");
    if (password.length > 200) return bad("Password is too long.");
    const isProtected = password.length > 0;
    if (isProtected && password.length < 6) return bad("Password must be at least 6 characters.");

    // Start hashing right away; it runs while we talk to Storage.
    const passwordHashP = isProtected ? hashPassword(password) : Promise.resolve(null);
    passwordHashP.catch(() => {}); // avoid unhandled rejection if we bail out early

    let id: string = randomUUID();
    let filePath: string | null = null;
    let fileName = "";
    let fileSizeBytes: number | null = null;
    let fileSize = "";
    let fileType: NoteFileType;
    let driveUrl: string | null = null;

    if (source === "drive") {
      driveUrl = required(str(fields, "driveUrl", 500), "Google Drive link");
      if (!isValidDriveLink(driveUrl)) return bad("Invalid Google Drive link.");
      fileType = "drive";
      fileName = "drive-link.pdf";
      fileSize = "—";
    } else if (isJson) {
      const ticket = readUploadTicket(fields.get("uploadTicket"));
      if (!ticket) return bad("Your upload expired. Please attach the file again.");
      ticketPath = ticket.path;
      const storage = getSupabaseServerClient();
      const actual = await getNoteFileSize(storage, ticket.path);
      if (actual === null) return bad("The file upload has not finished. Please try again.");
      if (actual > MAX_FILE_SIZE_BYTES || actual === 0) {
        await deleteNoteFile(storage, ticket.path).catch(() => {});
        return bad("File exceeds 10 MB.");
      }
      id = ticket.id;
      filePath = ticket.path;
      fileName = ticket.fileName;
      fileSizeBytes = actual;
      fileSize = formatFileSize(actual);
      fileType = fileKind(ticket.fileName);
    } else {
      const file = fields.get("file");
      if (!(file instanceof File)) return bad("Please attach a PDF or text file.");
      const err = validateUploadFile(file);
      if (err) return bad(err);
      fileType = fileKind(file.name);
      fileName = file.name;
      fileSizeBytes = file.size;
      fileSize = formatFileSize(file.size);
      ({ path: filePath } = await uploadNoteFile(getSupabaseServerClient(), file, id));
      uploadedPath = filePath;
    }

    const passwordHash = await passwordHashP;
    const slug = `${slugify(title) || "note"}-${id.slice(0, 8)}`;
    const row = await insertNote(getSupabaseServerClient(), {
      id, title, slug, department, semester, courseCode, courseTitle, author,
      content, tags, filePath, fileName, fileSizeBytes, fileSize, fileType,
      driveUrl, isProtected, passwordHash,
    });
    // New note must show up immediately in cached feeds.
    revalidateTag(NOTES_CACHE_TAG, { expire: 0 });
    return NextResponse.json({ note: toPublicNote(row) }, { status: 201 });
  } catch (err) {
    // Roll back a file this request stored if the DB insert failed.
    if (uploadedPath) {
      try { await deleteNoteFile(getSupabaseServerClient(), uploadedPath); } catch { /* best effort */ }
    }
    if (err instanceof BadRequest) return bad(err.message);
    const message = err instanceof Error ? err.message : "Upload failed.";
    // A duplicate id means this ticket was already used — don't leak DB details.
    if (ticketPath && /duplicate|unique/i.test(message)) return bad("This file was already submitted.", 409);
    return bad(message.startsWith("Database") || message.startsWith("Storage") ? "Upload failed. Please try again." : message, 500);
  }
}
