/**
 * Server-side barrel for the Supabase helpers.
 * Do NOT import this from a Client Component — it pulls in the
 * service-role client (`server-only`). Client code should import
 * `getSupabaseBrowserClient` from `./client` directly.
 */
export { getSupabaseBrowserClient } from "./client";
export { NOTES_BUCKET, SIGNED_URL_TTL_SECONDS, getSupabaseServerClient } from "./server";
export { hashPassword, verifyPassword } from "./password";
export {
  MAX_FILE_SIZE_BYTES,
  createNoteDownloadUrl,
  deleteNoteFile,
  uploadNoteFile,
  validateUploadFile,
} from "./storage";
export {
  getNoteRowById,
  getPublicNoteById,
  incrementDownloads,
  insertNote,
  listPublicNotes,
  toPublicNote,
} from "./notes";
export type { DbNote, ListNotesFilter, NewNoteInput } from "./notes";
export { isRateLimited } from "./rate-limit";
