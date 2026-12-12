import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NOTES_BUCKET, SIGNED_URL_TTL_SECONDS } from "./server";

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME = ["application/pdf", "text/plain", "text/markdown"];
const ALLOWED_EXT = [".pdf", ".txt", ".md"];

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "note";
}

/** Server-side file check — the client check is UX only, never trust it. */
export function validateUploadFile(file: File): string | null {
  const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  if (!ALLOWED_MIME.includes(file.type) && !ALLOWED_EXT.includes(ext)) {
    return "Only PDF or text files are allowed.";
  }
  if (file.size === 0) return "File is empty.";
  if (file.size > MAX_FILE_SIZE_BYTES) return "File exceeds 10 MB.";
  return null;
}

/** Upload to the private bucket. Returns the storage path (never a public URL). */
export async function uploadNoteFile(
  supabase: SupabaseClient,
  file: File,
  noteId: string,
): Promise<{ path: string }> {
  const err = validateUploadFile(file);
  if (err) throw new Error(err);
  const path = `notes/${noteId}/${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from(NOTES_BUCKET)
    .upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);
  return { path };
}

export async function createNoteDownloadUrl(
  supabase: SupabaseClient,
  filePath: string,
  expiresIn = SIGNED_URL_TTL_SECONDS,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(NOTES_BUCKET)
    .createSignedUrl(filePath, expiresIn);
  if (error || !data?.signedUrl) throw new Error("Could not create download link.");
  return data.signedUrl;
}

export async function deleteNoteFile(supabase: SupabaseClient, filePath: string): Promise<void> {
  await supabase.storage.from(NOTES_BUCKET).remove([filePath]);
}
