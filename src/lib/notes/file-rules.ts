/**
 * Upload rules shared by the browser and the server.
 * The client uses them for instant feedback; the server re-checks everything.
 * Keep this file free of browser/Node-only APIs so both sides can import it.
 */

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (matches the bucket limit)
export const MAX_FILE_SIZE_LABEL = "10 MB";

export const ACCEPTED_MIME_TYPES = ["application/pdf", "text/plain", "text/markdown"] as const;
export const ACCEPTED_EXTENSIONS = [".pdf", ".txt", ".md"] as const;
/** `accept` attribute for <input type="file">. */
export const FILE_INPUT_ACCEPT = [...ACCEPTED_EXTENSIONS, ...ACCEPTED_MIME_TYPES].join(",");

export type UploadKind = "pdf" | "text";

export interface FileMeta {
  name: string;
  size: number;
  type?: string;
}

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

export function fileKind(name: string): UploadKind {
  return fileExtension(name) === ".pdf" ? "pdf" : "text";
}

/**
 * Canonical content type, derived from the extension. Browsers report `.md`
 * as "", "text/plain" or "text/x-markdown" depending on the OS, and the
 * bucket only accepts the three allowed MIME types, so never trust `file.type`.
 */
export function contentTypeFor(name: string): (typeof ACCEPTED_MIME_TYPES)[number] {
  const ext = fileExtension(name);
  if (ext === ".pdf") return "application/pdf";
  if (ext === ".md") return "text/markdown";
  return "text/plain";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Returns an error message, or null when the file is acceptable. */
export function validateFileMeta(file: FileMeta): string | null {
  const extOk = (ACCEPTED_EXTENSIONS as readonly string[]).includes(fileExtension(file.name));
  const mimeOk = !!file.type && (ACCEPTED_MIME_TYPES as readonly string[]).includes(file.type);
  // Extension is the source of truth; an allowed MIME with an odd extension is still rejected
  // because the stored content type is derived from the extension.
  if (!extOk) {
    return mimeOk
      ? "Please rename the file to end in .pdf, .txt or .md."
      : "Only PDF (.pdf) or text (.txt, .md) files are allowed.";
  }
  if (!Number.isFinite(file.size) || file.size <= 0) return "That file is empty.";
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `File is ${formatFileSize(file.size)} — the limit is ${MAX_FILE_SIZE_LABEL}.`;
  }
  return null;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_+/g, "_").slice(-120) || "note";
}

/** "compiler_design-lexical.analysis.pdf" -> "Compiler design lexical analysis" */
export function titleFromFileName(name: string): string {
  const base = name.replace(/\.[^.]+$/, "").replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "";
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
