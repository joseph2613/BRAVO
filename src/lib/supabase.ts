import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** true quand les clés Supabase sont présentes dans .env.local */
export const hasSupabase = Boolean(url && anon);

let client: SupabaseClient | null = null;

/** Client Supabase côté navigateur. Les règles RLS de la base protègent les données. */
export function sb(): SupabaseClient {
  if (!hasSupabase) throw new Error("Supabase n'est pas configuré (mode démo).");
  if (!client) client = createClient(url!, anon!);
  return client;
}

export const siteUrl = () =>
  (typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_SITE_URL) ?? "";
