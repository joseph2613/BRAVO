import { createHmac, timingSafeEqual } from "node:crypto";
import { markPaidFromSession, paymentsEnabled, type CheckoutSession } from "@/lib/server/pay";

/** Filet de sécurité : Stripe prévient ici quand un paiement est terminé (même si le client a fermé la page). */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !paymentsEnabled()) return new Response("non configuré", { status: 503 });
  const raw = await request.text();
  const header = request.headers.get("stripe-signature") ?? "";
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t);
  const expected = createHmac("sha256", secret).update(`${parts.t}.${raw}`).digest("hex");
  const given = Buffer.from(parts.v1 ?? "", "hex");
  const ok = given.length === 32 && timingSafeEqual(given, Buffer.from(expected, "hex")) && Math.abs(Date.now() / 1000 - t) < 300;
  if (!ok) return new Response("signature invalide", { status: 400 });

  const event = JSON.parse(raw) as { type: string; data: { object: CheckoutSession } };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    await markPaidFromSession(event.data.object);
  }
  return Response.json({ received: true });
}
