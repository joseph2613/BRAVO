import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/supabase";

// Clés SECRÈTES : seulement dans les variables d'environnement du serveur (Vercel), jamais dans le code.
const STRIPE_KEY = process.env.STRIPE_SECRET_KEY ?? "";
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Paiement en ligne actif seulement avec une clé Stripe de TEST et la clé serveur Supabase. */
export const paymentsEnabled = () => STRIPE_KEY.startsWith("sk_test_") && SERVICE_ROLE.length > 20;

export function admin() {
  return createClient(supabaseUrl, SERVICE_ROLE, { auth: { persistSession: false } });
}

type Params = Record<string, string | number>;

export async function stripe<T>(path: string, params?: Params, method: "GET" | "POST" = "POST"): Promise<T> {
  const body = params ? new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])) : undefined;
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${STRIPE_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: method === "POST" ? body : undefined,
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message ?? "Erreur Stripe");
  return json as T;
}

export type CheckoutSession = {
  id: string;
  url: string | null;
  payment_status: "paid" | "unpaid" | "no_payment_required";
  metadata: Record<string, string>;
  amount_total: number | null;
};

/** Passe un pourboire en "payé" après vérification auprès de Stripe. */
export async function markPaidFromSession(session: CheckoutSession) {
  const fid = session.metadata?.feedback_id;
  if (!fid || session.payment_status !== "paid") return false;
  const { error } = await admin()
    .from("feedbacks")
    .update({ tip_status: "paid" })
    .eq("id", fid)
    .eq("tip_status", "pending")
    .eq("tip_cents", session.amount_total ?? -1);
  if (error) throw new Error(error.message);
  return true;
}
