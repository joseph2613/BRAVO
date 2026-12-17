// Supabase Edge Function "connect" : un·e salarié·e connecté·e active ses virements (Stripe Connect Express, mode test).
// verify_jwt = true (appelée avec la session de l'utilisateur). Secret : STRIPE_SECRET_KEY (sk_test_…).
// Comptes créés avec l'API Accounts v2 (Stripe refuse désormais POST /v1/accounts pour les nouvelles plateformes).
// Les endpoints v1 (login_links, transfer_data[destination] des paiements) restent compatibles avec les comptes v2.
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

const STRIPE_V2_VERSION = "2026-12-16.endive";
async function stripeV2<T>(path: string, body?: unknown, method = "POST"): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v2/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${STRIPE_KEY}`,
      "Stripe-Version": STRIPE_V2_VERSION,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j?.error?.message ?? "Erreur Stripe");
  return j as T;
}

type CapStatus = { status?: string };
type AccountV2 = {
  id: string;
  configuration?: {
    recipient?: { capabilities?: { stripe_balance?: { stripe_transfers?: CapStatus; payouts?: CapStatus } } };
  };
};
type AccountV1 = { id: string; payouts_enabled: boolean; capabilities?: Record<string, string> };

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
      const id = row.stripe_account_id as string;
      const acct = await stripeV2<AccountV2>(`core/accounts/${id}?include=configuration.recipient`, undefined, "GET");
      const transfers = acct.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status;
      // Vue v1 du même compte : payouts_enabled = l'argent peut partir vers sa banque.
      const v1 = await stripe<AccountV1>(`accounts/${id}`, undefined, "GET");
      const ready = transfers === "active" && v1.payouts_enabled;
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
        const displayName = [emp.first_name, emp.last_name].filter(Boolean).join(" ");
        const acct = await stripeV2<AccountV2>("core/accounts", {
          ...(u.user.email ? { contact_email: u.user.email } : {}),
          display_name: displayName || undefined,
          // Rien d'autre sur l'identité : en France, Stripe exige un "account token" si la plateforme
          // envoie elle-même ces infos. L'employé·e les saisit dans le formulaire Stripe.
          identity: { country: "fr" },
          dashboard: "express",
          defaults: {
            currency: "eur",
            responsibilities: { fees_collector: "application", losses_collector: "application" },
          },
          configuration: {
            merchant: { capabilities: { card_payments: { requested: true } } },
            recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } },
          },
          metadata: { employee_id: emp.id },
        });
        accountId = acct.id;
        const { error } = await admin.from("employee_payouts").insert({ employee_id: emp.id, stripe_account_id: accountId });
        if (error) throw new Error(error.message);
      }
      const link = await stripeV2<{ url: string }>("core/account_links", {
        account: accountId,
        use_case: {
          type: "account_onboarding",
          account_onboarding: {
            configurations: ["merchant", "recipient"],
            refresh_url: `${origin}/moi?virements=relancer`,
            return_url: `${origin}/moi?virements=retour`,
          },
        },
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
