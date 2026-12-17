import { admin, paymentsEnabled, stripe, type CheckoutSession } from "@/lib/server/pay";

/** Le paiement par carte est-il disponible ? */
export async function GET() {
  return Response.json({ enabled: paymentsEnabled() });
}

/** Crée la page de paiement Stripe pour un pourboire déjà enregistré (montant relu en base, jamais pris du navigateur). */
export async function POST(request: Request) {
  if (!paymentsEnabled()) return Response.json({ error: "Paiement en ligne pas encore activé" }, { status: 503 });
  const { feedbackId } = (await request.json().catch(() => ({}))) as { feedbackId?: string };
  if (!feedbackId || !/^[0-9a-f-]{36}$/i.test(feedbackId)) return Response.json({ error: "Demande invalide" }, { status: 400 });

  const { data: fb } = await admin()
    .from("feedbacks")
    .select("id, tip_cents, tip_status, employee:employees(id, first_name)")
    .eq("id", feedbackId)
    .maybeSingle();
  const emp = (fb?.employee ?? null) as unknown as { id: string; first_name: string } | null;
  if (!fb || !emp || fb.tip_status !== "pending" || fb.tip_cents < 50) {
    return Response.json({ error: "Ce pourboire ne peut pas être payé" }, { status: 400 });
  }

  const origin = new URL(request.url).origin;
  const session = await stripe<CheckoutSession>("checkout/sessions", {
    mode: "payment",
    locale: "fr",
    "line_items[0][quantity]": 1,
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": fb.tip_cents,
    "line_items[0][price_data][product_data][name]": `Pourboire pour ${emp.first_name}`,
    "metadata[feedback_id]": fb.id,
    "payment_intent_data[metadata][feedback_id]": fb.id,
    success_url: `${origin}/merci/${emp.id}?paiement={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/merci/${emp.id}?annule=1`,
  });
  return Response.json({ url: session.url });
}
