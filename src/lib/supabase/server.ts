import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Private bucket. Files are never publicly readable — only signed URLs. */
export const NOTES_BUCKET = "study-notes";
/** Signed download URLs live for 1 hour. */
export const SIGNED_URL_TTL_SECONDS = 3600;

/**
 * Service-role client — SERVER ONLY. Bypasses RLS by design, so it must
 * never be imported by a Client Component. All access goes through API routes.
 */
let serverClient: SupabaseClient | null = null;

export function getSupabaseServerClient(): SupabaseClient {
  if (serverClient) return serverClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  }
  serverClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return serverClient;
}
