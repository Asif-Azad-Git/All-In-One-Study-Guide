import type { Note } from "@/types/note";

/** Client helpers for the Online Notes Sharing API routes. */

export async function fetchNotes(): Promise<Note[] | null> {
  try {
    // Server caches the feed and sends stale-while-revalidate headers — let the browser reuse it.
    const res = await fetch("/api/notes?limit=50");
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return Array.isArray(data?.notes) ? (data.notes as Note[]) : null;
  } catch {
    return null;
  }
}

export type VerifyResult =
  | { ok: true; downloadUrl: string }
  | { ok: false; status: number; error: string };

/** Server-side password check; returns a signed download URL on success. */
export async function verifyNoteDownload(
  id: string,
  password?: string,
): Promise<VerifyResult> {
  try {
    const res = await fetch("/api/notes/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, password: password ?? "" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.downloadUrl) {
      return {
        ok: false,
        status: res.status,
        error: data?.error ?? "Verification failed. Please try again.",
      };
    }
    return { ok: true, downloadUrl: data.downloadUrl as string };
  } catch {
    return { ok: false, status: 0, error: "Network error. Please try again." };
  }
}
