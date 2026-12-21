import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NOTES_BUCKET, SIGNED_URL_TTL_SECONDS } from "./server";
import {
  MAX_FILE_SIZE_BYTES,
  contentTypeFor,
  sanitizeFileName,
  validateFileMeta,
} from "@/lib/notes/file-rules";

export { MAX_FILE_SIZE_BYTES };

/** Server-side file check — the client check is UX only, never trust it. */
export function validateUploadFile(file: { name: string; size: number; type?: string }): string | null {
  return validateFileMeta(file);
}

export function noteFilePath(noteId: string, fileName: string): string {
  return `notes/${noteId}/${sanitizeFileName(fileName)}`;
}

/** Legacy path: upload a file that was posted to our server (multipart fallback). */
export async function uploadNoteFile(
  supabase: SupabaseClient,
  file: File,
  noteId: string,
): Promise<{ path: string }> {
  const err = validateUploadFile(file);
  if (err) throw new Error(err);
  const path = noteFilePath(noteId, file.name);
  const { error } = await supabase.storage
    .from(NOTES_BUCKET)
    .upload(path, file, { contentType: contentTypeFor(file.name), upsert: false });
  if (error) throw new Error(`Storage upload failed: ${error.message}`);
  return { path };
}

/**
 * Fast path: a one-time signed upload URL (valid 2h) so the browser PUTs the
 * file straight into the private bucket — no double hop through our server,
 * no serverless body-size limit, and real upload progress in the UI.
 */
export async function createNoteUploadUrl(
  supabase: SupabaseClient,
  path: string,
): Promise<{ signedUrl: string; token: string }> {
  const { data, error } = await supabase.storage.from(NOTES_BUCKET).createSignedUploadUrl(path);
  if (error || !data?.signedUrl) {
    throw new Error(`Could not prepare upload: ${error?.message ?? "no URL returned"}`);
  }
  return { signedUrl: data.signedUrl, token: data.token };
}

/** Size of an uploaded object, or null if it does not exist. */
export async function getNoteFileSize(supabase: SupabaseClient, path: string): Promise<number | null> {
  const { data, error } = await supabase.storage.from(NOTES_BUCKET).info(path);
  if (error || !data) return null;
  return typeof data.size === "number" ? data.size : null;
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
