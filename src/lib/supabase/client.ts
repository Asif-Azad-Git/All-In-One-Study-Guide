import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser (anon) client — safe to use in Client Components.
 * Only NEXT_PUBLIC_* vars are used here. Never put the service-role key here.
 */
let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  browserClient = createClient(url, anonKey);
  return browserClient;
}
