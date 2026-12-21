import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Stateless, tamper-proof "upload ticket".
 *
 * POST /api/notes/upload-url hands the browser a signed Storage upload URL so
 * the file goes straight to Supabase (it never streams through our server).
 * The ticket proves to POST /api/notes that *we* issued that storage path,
 * so a client cannot attach somebody else's file or an arbitrary path.
 */
export interface UploadTicket {
  /** Note id the file was reserved for. */
  id: string;
  /** Private storage path, e.g. notes/<id>/file.pdf */
  path: string;
  fileName: string;
  size: number;
  contentType: string;
  /** Expiry, unix ms. Signed upload URLs live for 2h. */
  exp: number;
}

export const UPLOAD_TICKET_TTL_MS = 2 * 60 * 60 * 1000;

function secret(): string {
  const s = process.env.UPLOAD_TICKET_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Missing UPLOAD_TICKET_SECRET / SUPABASE_SERVICE_ROLE_KEY");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(`upload-ticket:${payload}`).digest("base64url");
}

export function createUploadTicket(ticket: UploadTicket): string {
  const payload = Buffer.from(JSON.stringify(ticket)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** Returns the ticket when the signature is valid and it has not expired. */
export function readUploadTicket(token: unknown): UploadTicket | null {
  if (typeof token !== "string" || token.length > 4096) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  try {
    const expected = Buffer.from(sign(payload));
    const given = Buffer.from(mac);
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
    const t = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as UploadTicket;
    if (typeof t.exp !== "number" || t.exp < Date.now()) return null;
    if (typeof t.id !== "string" || typeof t.path !== "string" || !t.path.startsWith(`notes/${t.id}/`)) {
      return null;
    }
    return t;
  } catch {
    return null;
  }
}
