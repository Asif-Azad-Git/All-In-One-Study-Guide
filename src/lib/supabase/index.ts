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
  createNoteUploadUrl,
  deleteNoteFile,
  getNoteFileSize,
  noteFilePath,
  uploadNoteFile,
  validateUploadFile,
} from "./storage";
export {
  NOTES_CACHE_TAG,
  getNoteAccessRow,
  getNoteRowById,
  getPublicNoteById,
  getPublicNoteByIdCached,
  incrementDownloads,
  insertNote,
  isNoteId,
  listPublicNotes,
  listPublicNotesCached,
  toPublicNote,
} from "./notes";
export type { DbNote, ListNotesFilter, NewNoteInput, NoteAccessRow } from "./notes";
export { clientIp, isRateLimited } from "./rate-limit";
export { createUploadTicket, readUploadTicket } from "./upload-ticket";
export type { UploadTicket } from "./upload-ticket";
