"use client";

import { useEffect, useState } from "react";
import { BadgeCheck, Banknote, ExternalLink } from "lucide-react";
import { Button } from "./ui";
import { payoutDashboardUrl, payoutOnboardingUrl, payoutStatus, type PayoutStatus } from "@/lib/api";
import { hasSupabase } from "@/lib/supabase";

/** Sur son propre profil : activer les virements pour recevoir ses pourboires directement sur son compte. */
export function PayoutCard() {
  const [status, setStatus] = useState<PayoutStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasSupabase) return;
    const back = new URLSearchParams(location.search).get("virements");
    if (back) history.replaceState(null, "", location.pathname);
    payoutStatus()
      .then(setStatus)
      .catch((e: Error) => setError(e.message));
  }, []);

  if (!hasSupabase) return null;

  async function go(fn: () => Promise<string>) {
    setBusy(true);
    setError(null);
    try {
      location.href = await fn();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const ready = status?.payouts_enabled;
  return (
    <section className="mt-4 rounded-3xl bg-paper p-5 shadow-card">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-tomato ring-[1.5px] ring-ink">
          {ready ? <BadgeCheck className="size-5" /> : <Banknote className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[17px] font-extrabold">{ready ? "Virements activés" : "Recevoir mes pourboires"}</h2>
          <p className="mt-0.5 text-pretty text-[13.5px] text-muted">
            {!status
              ? "Vérification…"
              : ready
                ? "Les pourboires payés par carte arrivent directement sur votre compte bancaire, via Stripe."
                : status.connected
                  ? "Votre inscription Stripe n'est pas terminée. Reprenez-la pour recevoir vos pourboires."
                  : "Ajoutez votre compte bancaire en 3 minutes (inscription sécurisée Stripe). Les pourboires vous seront versés directement."}
          </p>
        </div>
      </div>
      {status &&
        (ready ? (
          <Button variant="ghost" className="mt-4 w-full" disabled={busy} onClick={() => go(payoutDashboardUrl)}>
            <ExternalLink className="size-4" /> Voir mes virements
          </Button>
        ) : (
          <Button className="mt-4 w-full" disabled={busy} onClick={() => go(payoutOnboardingUrl)}>
            {busy ? "Ouverture…" : status.connected ? "Terminer mon inscription" : "Activer mes virements"}
          </Button>
        ))}
      <p className="mt-2 text-center text-[11.5px] text-muted">Mode test : aucune vraie donnée bancaire n&apos;est nécessaire.</p>
      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    </section>
  );
}
