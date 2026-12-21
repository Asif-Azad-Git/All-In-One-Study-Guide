/** Client-side validation for the upload UI. The server re-validates everything. */
import { validateFileMeta } from "@/lib/notes/file-rules";

export {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL,
  formatFileSize,
  isValidDriveLink,
  slugify,
} from "@/lib/notes/file-rules";

/** Returns an error message, or null when the file is valid. */
export function validateNoteFile(file: File): string | null {
  return validateFileMeta(file);
}
