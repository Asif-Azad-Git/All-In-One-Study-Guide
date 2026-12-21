/**
 * Minimal in-memory sliding-window rate limiter for the API routes.
 * Good enough for a single instance; for multi-instance production, swap in
 * Upstash Redis / Vercel KV behind the same interface.
 */
const hits = new Map<string, number[]>();
let lastSweep = 0;
const SWEEP_EVERY_MS = 5 * 60 * 1000;
const MAX_WINDOW_MS = 60 * 60 * 1000; // longest window used by any caller

/** Drop stale keys so the map cannot grow without bound under heavy traffic. */
function sweep(now: number) {
  if (now - lastSweep < SWEEP_EVERY_MS) return;
  lastSweep = now;
  for (const [key, list] of hits) {
    if (!list.length || now - list[list.length - 1] > MAX_WINDOW_MS) hits.delete(key);
  }
}

export function isRateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  sweep(now);
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}

export function clientIp(req: Request): string {
  const h = req.headers;
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
