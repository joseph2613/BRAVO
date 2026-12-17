// Supabase Edge Function "connect" : un·e salarié·e connecté·e active ses virements (Stripe Connect Express, mode test).
// verify_jwt = true (appelée avec la session de l'utilisateur). Secret : STRIPE_SECRET_KEY (sk_test_…).
import { createClient } from "jsr:@supabase/supabase-js@2";

const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const ALLOWED_ORIGINS = [/^https:\/\/bravo-pz2o\.vercel\.app$/, /^https:\/\/bravo-[a-z0-9-]+\.vercel\.app$/, /^http:\/\/localhost:\d+$/];
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function stripe<T>(path: string, params?: Record<string, string | number | boolean>, method = "POST"): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${STRIPE_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: params ? new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])) : undefined,
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j?.error?.message ?? "Erreur Stripe");
  return j as T;
}

type Account = { id: string; charges_enabled: boolean; payouts_enabled: boolean; capabilities?: Record<string, string> };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!STRIPE_KEY.startsWith("sk_test_")) return json({ error: "Paiements pas encore activés" }, 503);
  try {
    // Qui appelle ? (jeton de session Supabase)
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = await admin.auth.getUser(token);
    if (!u?.user) return json({ error: "Connectez-vous d'abord" }, 401);
    const { data: emp } = await admin
      .from("employees")
      .select("id, first_name, last_name, establishment_id")
      .eq("profile_id", u.user.id)
      .eq("active", true)
      .maybeSingle();
    if (!emp) return json({ error: "Aucune fiche salarié reliée à ce compte" }, 404);

    const body = (await req.json().catch(() => ({}))) as { action?: string; origin?: string };
    const { data: row } = await admin.from("employee_payouts").select("*").eq("employee_id", emp.id).maybeSingle();

    // État des virements (et mise à jour depuis Stripe)
    if (body.action === "status") {
      if (!row) return json({ connected: false, payouts_enabled: false });
      const acct = await stripe<Account>(`accounts/${row.stripe_account_id}`, undefined, "GET");
      const ready = acct.payouts_enabled && acct.capabilities?.transfers === "active";
      if (ready !== row.payouts_enabled) {
        await admin.from("employee_payouts").update({ payouts_enabled: ready, updated_at: new Date().toISOString() }).eq("employee_id", emp.id);
      }
      return json({ connected: true, payouts_enabled: ready });
    }

    // Lien d'inscription Stripe (création du compte au premier passage)
    if (body.action === "onboard") {
      const origin = body.origin ?? "";
      if (!ALLOWED_ORIGINS.some((r) => r.test(origin))) return json({ error: "Demande invalide" }, 400);
      let accountId = row?.stripe_account_id as string | undefined;
      if (!accountId) {
        const acct = await stripe<Account>("accounts", {
          type: "express",
          country: "FR",
          email: u.user.email ?? "",
          "business_type": "individual",
          "individual[first_name]": emp.first_name,
          ...(emp.last_name ? { "individual[last_name]": emp.last_name } : {}),
          "capabilities[transfers][requested]": true,
          "capabilities[card_payments][requested]": true,
          "business_profile[product_description]": "Pourboires reçus via Hapicy",
          "business_profile[mcc]": "5812",
          "metadata[employee_id]": emp.id,
        });
        accountId = acct.id;
        const { error } = await admin.from("employee_payouts").insert({ employee_id: emp.id, stripe_account_id: accountId });
        if (error) throw new Error(error.message);
      }
      const link = await stripe<{ url: string }>("account_links", {
        account: accountId,
        type: "account_onboarding",
        refresh_url: `${origin}/moi?virements=relancer`,
        return_url: `${origin}/moi?virements=retour`,
      });
      return json({ url: link.url });
    }

    // Accès au tableau de bord Stripe Express (voir ses virements)
    if (body.action === "dashboard") {
      if (!row) return json({ error: "Virements pas encore activés" }, 400);
      const link = await stripe<{ url: string }>(`accounts/${row.stripe_account_id}/login_links`, {});
      return json({ url: link.url });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
