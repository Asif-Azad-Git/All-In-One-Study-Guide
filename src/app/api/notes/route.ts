import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { deleteNoteFile, uploadNoteFile, validateUploadFile } from "@/lib/supabase/storage";
import { hashPassword } from "@/lib/supabase/password";
import { insertNote, listPublicNotes, toPublicNote } from "@/lib/supabase/notes";
import { isRateLimited } from "@/lib/supabase/rate-limit";
import { slugify } from "@/components/features/notes/upload/validation";
import type { NoteFileType } from "@/types/note";

// No `runtime` / `dynamic` segment config: next.config.ts enables
// `cacheComponents`, which rejects them. Route handlers using the
// request object are dynamic by default.
function str(form: FormData, key: string, max: number): string {
  const v = String(form.get(key) ?? "").trim();
  if (v.length > max) throw new Error(`${key} is too long (max ${max} chars).`);
  return v;
}
function required(value: string, label: string): string {
  if (!value) throw new Error(`${label} is required.`);
  return value;
}
function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/** GET /api/notes?department=CSE&semester=Fall%202026-27&courseCode=CSE%204211&limit=20 — public fields only. */
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams;
    const notes = await listPublicNotes(getSupabaseServerClient(), {
      department: q.get("department") ?? undefined,
      semester: q.get("semester") ?? undefined,
      courseCode: q.get("courseCode") ?? undefined,
      limit: Number(q.get("limit") ?? 20),
    });
    return NextResponse.json({ notes });
  } catch {
    return NextResponse.json({ error: "Could not load notes." }, { status: 500 });
  }
}

/**
 * POST /api/notes — multipart/form-data from UploadNoteModal.
 * File upload OR Drive link. Password (if any) is hashed here, never stored raw.
 * Returns the public note only — no password hash, no private file URL.
 */
export async function POST(req: NextRequest) {
  if (isRateLimited(`upload:${clientIp(req)}`, 10, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429 });
  }
  let uploadedPath: string | null = null;
  try {
    const form = await req.formData();
    const title = required(str(form, "title", 200), "Title");
    const author = required(str(form, "author", 100), "Author");
    const department = required(str(form, "department", 100), "Department");
    const semester = required(str(form, "semester", 100), "Semester");
    const courseCode = required(str(form, "courseCode", 50), "Course code");
    const courseTitle = required(str(form, "courseTitle", 200), "Course title");
    const content = required(str(form, "content", 5000), "Summary");
    const tags = str(form, "tags", 500)
      .split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 10);
    const source = str(form, "source", 10);
    const password = str(form, "password", 200);
    const isProtected = password.length > 0;
    if (isProtected && password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    let filePath: string | null = null;
    let fileName = "";
    let fileSizeBytes: number | null = null;
    let fileSize = "";
    let fileType: NoteFileType;
    let driveUrl: string | null = null;

    const id = randomUUID();
    const file = form.get("file");

    if (source === "drive") {
      driveUrl = required(str(form, "driveUrl", 500), "Google Drive link");
      let url: URL;
      try { url = new URL(driveUrl); } catch { return NextResponse.json({ error: "Invalid Google Drive link." }, { status: 400 }); }
      if (url.protocol !== "https:" || !(url.hostname === "drive.google.com" || url.hostname.endsWith(".drive.google.com") || url.hostname === "docs.google.com")) {
        return NextResponse.json({ error: "Invalid Google Drive link." }, { status: 400 });
      }
      fileType = "drive";
      fileName = "drive-link.pdf";
      fileSize = "—";
    } else {
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Please attach a PDF or text file." }, { status: 400 });
      }
      const err = validateUploadFile(file);
      if (err) return NextResponse.json({ error: err }, { status: 400 });
      const ext = file.name.split(".").pop()?.toLowerCase();
      fileType = ext === "pdf" ? "pdf" : "text";
      fileName = file.name;
      fileSizeBytes = file.size;
      fileSize = formatBytes(file.size);
      const supabase = getSupabaseServerClient();
      ({ path: filePath } = await uploadNoteFile(supabase, file, id));
      uploadedPath = filePath;
    }

    const passwordHash = isProtected ? await hashPassword(password) : null;
    const slug = `${slugify(title) || "note"}-${id.slice(0, 8)}`;
    const row = await insertNote(getSupabaseServerClient(), {
      id, title, slug, department, semester, courseCode, courseTitle, author,
      content, tags, filePath, fileName, fileSizeBytes, fileSize, fileType,
      driveUrl, isProtected, passwordHash,
    });
    return NextResponse.json({ note: toPublicNote(row) }, { status: 201 });
  } catch (err) {
    // Roll back the storage upload if the DB insert failed.
    if (uploadedPath) {
      try { await deleteNoteFile(getSupabaseServerClient(), uploadedPath); } catch { /* best effort */ }
    }
    const message = err instanceof Error ? err.message : "Upload failed.";
    const status = message.includes("required") || message.includes("too long") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
