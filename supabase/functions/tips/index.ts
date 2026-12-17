// Supabase Edge Function "tips" : pourboires par carte avec Stripe Checkout (mode test).
// Secrets : STRIPE_SECRET_KEY (sk_test_…). SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
// verify_jwt = false (appelée par des clients sans compte, depuis la page merci).
import { createClient } from "jsr:@supabase/supabase-js@2";

const STRIPE_KEY = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
const ALLOWED_ORIGINS = [/^https:\/\/bravo-pz2o\.vercel\.app$/, /^https:\/\/bravo-[a-z0-9-]+\.vercel\.app$/, /^http:\/\/localhost:\d+$/];

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const enabled = () => STRIPE_KEY.startsWith("sk_test_");

type Session = {
  id: string;
  url: string | null;
  payment_status: string;
  amount_total: number | null;
  metadata: Record<string, string>;
};

async function stripe<T>(path: string, params?: Record<string, string | number>, method = "POST"): Promise<T> {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${STRIPE_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: params ? new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])) : undefined,
  });
  const j = await res.json();
  if (!res.ok) throw new Error(j?.error?.message ?? "Erreur Stripe");
  return j as T;
}

async function markPaid(s: Session) {
  const fid = s.metadata?.feedback_id;
  if (!fid || s.payment_status !== "paid") return false;
  const { error } = await admin
    .from("feedbacks")
    .update({ tip_status: "paid" })
    .eq("id", fid)
    .eq("tip_status", "pending")
    .eq("tip_cents", s.amount_total ?? -1);
  if (error) throw new Error(error.message);
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") return json({ enabled: enabled() });
  if (!enabled()) return json({ error: "Paiement en ligne pas encore activé" }, 503);

  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string; feedbackId?: string; sessionId?: string; origin?: string };

    if (body.action === "checkout") {
      const fid = body.feedbackId ?? "";
      const origin = body.origin ?? "";
      if (!/^[0-9a-f-]{36}$/i.test(fid) || !ALLOWED_ORIGINS.some((r) => r.test(origin))) return json({ error: "Demande invalide" }, 400);
      const { data: fb } = await admin
        .from("feedbacks")
        .select("id, tip_cents, tip_status, employee:employees(id, first_name)")
        .eq("id", fid)
        .maybeSingle();
      const emp = (fb?.employee ?? null) as { id: string; first_name: string } | null;
      if (!fb || !emp || fb.tip_status !== "pending" || fb.tip_cents < 50) return json({ error: "Ce pourboire ne peut pas être payé" }, 400);
      // Stripe Connect : si le/la salarié·e a activé ses virements, le pourboire lui est versé directement.
      const { data: payout } = await admin
        .from("employee_payouts")
        .select("stripe_account_id, payouts_enabled")
        .eq("employee_id", emp.id)
        .maybeSingle();
      const destination = payout?.payouts_enabled ? { "payment_intent_data[transfer_data][destination]": payout.stripe_account_id } : {};
      const s = await stripe<Session>("checkout/sessions", {
        mode: "payment",
        "managed_payments[enabled]": "false",
        locale: "fr",
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": "eur",
        "line_items[0][price_data][unit_amount]": fb.tip_cents,
        "line_items[0][price_data][product_data][name]": `Pourboire pour ${emp.first_name}`,
        "metadata[feedback_id]": fb.id,
        "payment_intent_data[metadata][feedback_id]": fb.id,
        ...destination,
        success_url: `${origin}/merci/${emp.id}?paiement={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/merci/${emp.id}?annule=1`,
      });
      return json({ url: s.url });
    }

    if (body.action === "confirm") {
      const sid = body.sessionId ?? "";
      if (!/^cs_test_[A-Za-z0-9]+$/.test(sid)) return json({ paid: false }, 400);
      const s = await stripe<Session>(`checkout/sessions/${sid}`, undefined, "GET");
      const paid = s.payment_status === "paid";
      if (paid) await markPaid(s);
      return json({ paid, amount: s.amount_total });
    }

    return json({ error: "Action inconnue" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
