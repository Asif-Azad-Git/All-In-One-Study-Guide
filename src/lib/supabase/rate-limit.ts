/**
 * Minimal in-memory rate limiter for the API routes.
 * Good enough for the free tier / single-instance dev; for multi-instance
 * production, replace with Upstash Redis / Vercel KV using the same interface.
 */
const hits = new Map<string, number[]>();

export function isRateLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}
