// Supabase Edge Function "stripe-webhook" : Stripe prévient ici quand un paiement est terminé.
// Secrets : STRIPE_WEBHOOK_SECRET (whsec_…). verify_jwt = false (appelée par Stripe, signature vérifiée ci-dessous).
import { createClient } from "jsr:@supabase/supabase-js@2";

const SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

async function hmacHex(key: string, msg: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

Deno.serve(async (req) => {
  if (!SECRET) return new Response("non configuré", { status: 503 });
  const raw = await req.text();
  const header = req.headers.get("stripe-signature") ?? "";
  const items = header.split(",").map((p) => p.split("="));
  const t = items.find(([k]) => k === "t")?.[1] ?? "";
  const v1s = items.filter(([k]) => k === "v1").map(([, v]) => v);
  const expected = await hmacHex(SECRET, `${t}.${raw}`);
  const fresh = Math.abs(Date.now() / 1000 - Number(t)) < 300;
  if (!fresh || !v1s.some((v) => safeEqual(v, expected))) return new Response("signature invalide", { status: 400 });

  const event = JSON.parse(raw) as {
    type: string;
    data: { object: { payment_status: string; amount_total: number | null; metadata: Record<string, string> } };
  };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object;
    const fid = s.metadata?.feedback_id;
    if (fid && s.payment_status === "paid") {
      await admin
        .from("feedbacks")
        .update({ tip_status: "paid" })
        .eq("id", fid)
        .eq("tip_status", "pending")
        .eq("tip_cents", s.amount_total ?? -1);
    }
  }
  return new Response(JSON.stringify({ received: true }), { headers: { "Content-Type": "application/json" } });
});
