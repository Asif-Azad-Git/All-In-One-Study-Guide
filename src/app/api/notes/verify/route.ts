import { NextRequest, NextResponse, after } from "next/server";
import { getSupabaseServerClient, SIGNED_URL_TTL_SECONDS } from "@/lib/supabase/server";
import { createNoteDownloadUrl } from "@/lib/supabase/storage";
import { verifyPassword } from "@/lib/supabase/password";
import { getNoteAccessRow, incrementDownloads } from "@/lib/supabase/notes";
import { clientIp, isRateLimited } from "@/lib/supabase/rate-limit";

// No `runtime` / `dynamic` segment config: next.config.ts enables
// `cacheComponents`, which rejects them. Route handlers using the
// request object are dynamic by default.

/**
 * POST /api/notes/verify { id, password? }
 * Server-side password check. On success only, returns a temporary
 * signed download URL (1h) — or the Drive link for Drive notes.
 * No password hash or storage path is ever returned.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body?.id ?? "").trim();
    const password = String(body?.password ?? "");
    if (!id) return NextResponse.json({ error: "Note id is required." }, { status: 400 });

    // 5 attempts / 15 min per note + IP — stops password guessing.
    if (isRateLimited(`verify:${clientIp(req)}:${id}`, 5, 15 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
    }

    const supabase = getSupabaseServerClient();
    const row = await getNoteAccessRow(supabase, id);
    if (!row) return NextResponse.json({ error: "Note not found." }, { status: 404 });

    if (row.is_protected) {
      if (!row.password_hash || !(await verifyPassword(password, row.password_hash))) {
        // Generic message — do not reveal whether the id or the password was wrong.
        return NextResponse.json({ error: "Invalid password." }, { status: 401 });
      }
    }

    let downloadUrl: string;
    if (row.file_type === "drive" && row.drive_url) {
      downloadUrl = row.drive_url;
    } else if (row.file_path) {
      downloadUrl = await createNoteDownloadUrl(supabase, row.file_path);
    } else {
      return NextResponse.json({ error: "This note has no file attached." }, { status: 404 });
    }

    // Count the download after the response is sent — never delays the user.
    after(async () => {
      try { await incrementDownloads(supabase, id); } catch { /* best effort */ }
    });

    return NextResponse.json(
      {
        downloadUrl,
        fileName: row.file_name,
        fileType: row.file_type,
        expiresIn: row.file_type === "drive" ? null : SIGNED_URL_TTL_SECONDS,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Verification failed. Please try again." }, { status: 500 });
  }
}
