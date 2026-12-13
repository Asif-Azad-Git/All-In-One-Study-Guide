/** Shared client-side validation for Role 3 (Upload). Server re-validates everything. */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_FILE_SIZE_LABEL = "10 MB";

export const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "text/plain",
  "text/markdown",
] as const;

export const ACCEPTED_EXTENSIONS = [".pdf", ".txt", ".md"] as const;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Returns an error message, or null when the file is valid. */
export function validateNoteFile(file: File): string | null {
  const ext = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
  const mimeOk = (ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type);
  // Some browsers report .md as text/plain / empty — accept by extension too.
  const extOk = (ACCEPTED_EXTENSIONS as readonly string[]).includes(ext);
  if (!mimeOk && !extOk) {
    return "Only PDF (.pdf) or Text (.txt, .md) files are allowed.";
  }
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is ${formatFileSize(file.size)} — max ${MAX_FILE_SIZE_LABEL}.`;
  }
  return null;
}

export function isValidDriveLink(url: string): boolean {
  try {
    const u = new URL(url.trim());
    return (
      u.protocol === "https:" &&
      (u.hostname === "drive.google.com" ||
        u.hostname.endsWith(".drive.google.com") ||
        u.hostname === "docs.google.com")
    );
  } catch {
    return false;
  }
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
