import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Adresse et clé PUBLIQUES du projet Supabase "hapicy" (faites pour être dans le navigateur :
// la sécurité vient des règles RLS de la base). Les variables d'environnement, si présentes, passent avant.
// Ne jamais mettre ici la clé "service_role" ni un mot de passe.
const DEFAULT_URL = "https://artmlyymrpzcapzxcaia.supabase.co";
const DEFAULT_ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFydG1seXltcnB6Y2FwenhjYWlhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MTA3MzMsImV4cCI6MjExMzA4NjczM30.EbVsgWbUvlQpVsV1XV7RGWvSV-9OyNTNYI4EkWKT-iw";

const forceDemo = process.env.NEXT_PUBLIC_DEMO === "1";
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_ANON;
const url = forceDemo ? undefined : process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
const anon = forceDemo ? undefined : process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_ANON;

/** true quand Supabase est branché (mettre NEXT_PUBLIC_DEMO=1 pour forcer le mode démo) */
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
