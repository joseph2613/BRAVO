import { markPaidFromSession, paymentsEnabled, stripe, type CheckoutSession } from "@/lib/server/pay";

/** Au retour de Stripe : vérifie le paiement auprès de Stripe puis marque le pourboire comme payé. */
export async function POST(request: Request) {
  if (!paymentsEnabled()) return Response.json({ paid: false }, { status: 503 });
  const { sessionId } = (await request.json().catch(() => ({}))) as { sessionId?: string };
  if (!sessionId || !/^cs_test_[A-Za-z0-9]+$/.test(sessionId)) return Response.json({ paid: false }, { status: 400 });
  const session = await stripe<CheckoutSession>(`checkout/sessions/${sessionId}`, undefined, "GET");
  const paid = session.payment_status === "paid";
  if (paid) await markPaidFromSession(session);
  return Response.json({ paid, amount: session.amount_total });
}
