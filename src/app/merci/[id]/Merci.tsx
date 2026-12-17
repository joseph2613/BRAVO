"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Award,
  Check,
  Hand,
  Lightbulb,
  Lock,
  Smile,
  Star,
  Zap,
} from "lucide-react";
import {
  Avatar,
  BackButton,
  Burst,
  Button,
  Logo,
  Spinner,
  cx,
} from "@/components/ui";
import {
  confirmTipPayment,
  getEmployee,
  paymentsAvailable,
  startTipPayment,
  submitFeedback,
} from "@/lib/api";
import { euros } from "@/lib/format";
import { useSession } from "@/lib/session";
import { qualityColor } from "@/lib/colors";
import { QUALITIES, type Employee, type Establishment } from "@/lib/types";

const MOODS = [
  "",
  "Peut mieux faire",
  "Correct",
  "Bien",
  "Très bien",
  "Exceptionnel !",
];
const TIPS = [0, 500, 1000, 2000];

export default function Merci({ id }: { id: string }) {
  const { demo } = useSession();
  const [data, setData] = useState<{
    employee: Employee | null;
    establishment: Establishment | null;
  } | null>(null);
  const [rating, setRating] = useState(0);
  const [qualities, setQualities] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [clientName, setClientName] = useState("");
  const [tip, setTip] = useState<number>(1000);
  const [custom, setCustom] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [payments, setPayments] = useState(false);
  const [paidCents, setPaidCents] = useState<number | null>(null);
  // Si le paiement échoue, on réessaie avec le même merci (sans le renvoyer une 2e fois).
  const [savedId, setSavedId] = useState<{ id: string; cents: number } | null>(
    null,
  );

  // Paiement par carte disponible ? Et retour depuis la page de paiement Stripe.
  useEffect(() => {
    paymentsAvailable().then(setPayments);
    const q = new URLSearchParams(location.search);
    const session = q.get("paiement");
    if (session) {
      history.replaceState(null, "", location.pathname);
      confirmTipPayment(session)
        .then((r) => {
          if (r.paid) setPaidCents(r.amount ?? 0);
          setDone(true);
        })
        .catch(() => setDone(true));
    } else if (q.get("annule")) {
      history.replaceState(null, "", location.pathname);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- message affiché au retour d'un paiement annulé
      setError(
        "Paiement annulé : votre note et votre message sont bien enregistrés, sans pourboire.",
      );
    }
  }, []);

  useEffect(() => {
    getEmployee(id)
      .then(setData)
      .catch(() => setData({ employee: null, establishment: null }));
  }, [id]);

  if (!data) return <Spinner />;
  const { employee: emp, establishment: est } = data;
  if (!emp || !emp.active) {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center p-6 text-center">
        <div>
          <Burst className="mx-auto size-10" />
          <h1 className="mt-4 font-display text-2xl font-semibold">
            Ce QR code n&apos;est plus actif
          </h1>
          <p className="mt-2 text-muted">
            Demandez à l&apos;équipe de vous en indiquer un autre.
          </p>
          <Link href="/" className="mt-6 inline-block font-semibold underline">
            Découvrir Hapicy
          </Link>
        </div>
      </div>
    );
  }

  const tipCents =
    tip === -1
      ? Math.round((parseFloat(custom.replace(",", ".")) || 0) * 100)
      : tip;
  const canShare = rating >= 4 && message.trim().length > 0;

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const cents = Math.min(Math.max(tipCents, 0), 50000);
      const feedbackId =
        savedId && savedId.cents === cents
          ? savedId.id
          : await submitFeedback({
              employee_id: emp!.id,
              rating,
              qualities,
              message,
              client_name: clientName,
              tip_cents: cents,
              public_consent: canShare && consent,
            });
      setSavedId({ id: feedbackId, cents });
      if (payments && cents >= 50) {
        // Direction la page de paiement sécurisée de Stripe (mode test : aucune vraie carte débitée).
        location.href = await startTipPayment(feedbackId);
        return;
      }
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-night px-6 py-10 text-center text-white">
        <Confetti />
        <div className="relative mx-auto grid w-full max-w-sm gap-7">
          <div className="relative mx-auto">
            <span className="block rounded-full bg-tomato p-1.5">
              <Avatar
                name={`${emp.first_name} ${emp.last_name ?? ""}`}
                src={emp.photo_url}
                size={112}
              />
            </span>
            <span className="absolute -bottom-1 -right-1 grid size-11 animate-pop place-items-center rounded-full bg-tomato text-black ring-2 ring-night">
              <Check className="size-6" strokeWidth={3.2} />
            </span>
          </div>
          <div>
            <h1 className="font-display text-[56px] font-extrabold leading-none tracking-tight">
              Merci !
            </h1>
            <p className="mt-4 text-[18px] font-medium leading-snug text-white/80">
              {emp.first_name} va recevoir votre merci
              {(paidCents ?? tipCents) > 0 && (
                <>
                  {" "}
                  et votre pourboire de{" "}
                  <b>
                    {euros(
                      paidCents ?? tipCents,
                      (paidCents ?? tipCents) % 100 !== 0,
                    )}
                  </b>
                </>
              )}
              .
            </p>
            {paidCents !== null ? (
              <p className="mx-auto mt-4 max-w-xs rounded-2xl bg-white/10 px-4 py-3 text-[13px] text-white/80">
                Paiement reçu. Mode test : aucune vraie carte n&apos;a été
                débitée.
              </p>
            ) : (
              tipCents > 0 && (
                <p className="mx-auto mt-4 max-w-xs rounded-2xl bg-white/10 px-4 py-3 text-[13px] text-white/80">
                  {demo
                    ? "Démo : aucun paiement n'est effectué."
                    : "Le paiement en ligne (Stripe) arrive bientôt : votre pourboire est enregistré, aucun montant n'a été débité."}
                </p>
              )
            )}
          </div>
          <div className="grid gap-2.5">
            <Link href="/inscription?role=membre">
              <Button variant="white" className="h-14 w-full">
                Suivre {emp.first_name} sur Hapicy
              </Button>
            </Link>
            <Link
              href="/communaute"
              className="py-2 font-display text-[15px] font-bold text-white/90"
            >
              Voir la communauté
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const ICONS: Record<string, typeof Smile> = {
    accueil: Hand,
    sourire: Smile,
    conseil: Lightbulb,
    rapidite: Zap,
    professionnalisme: Award,
  };

  return (
    <div className="min-h-dvh bg-night">
      <div className="mx-auto max-w-md">
        {/* ---------- En-tête sombre ---------- */}
        <div className="relative isolate overflow-hidden px-6 pb-14 pt-5 text-center text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BackButton light fallback="/" />
              <Logo light />
            </div>
            {est && (
              <span className="max-w-[55%] truncate rounded-full bg-white/10 px-3 py-1.5 font-display text-[12px] font-bold text-white/85 ring-1 ring-white/10">
                {est.name}
              </span>
            )}
          </div>
          <div className="mt-8 inline-block animate-pop">
            <Avatar
              name={`${emp.first_name} ${emp.last_name ?? ""}`}
              src={emp.photo_url}
              size={104}
              story
            />
          </div>
          <p className="mt-4 text-[14px] font-medium text-white/60">
            Vous venez d&apos;être servi par
          </p>
          <h1 className="font-display text-[52px] font-extrabold leading-[1.05] tracking-tight">
            {emp.first_name}
          </h1>
          <p className="mt-1 text-[14px] text-white/55">
            {emp.job_title}
            {est?.city ? ` · ${est.city}` : ""}
          </p>
        </div>

        {/* ---------- Feuille blanche ---------- */}
        <div className="-mt-8 grid gap-8 rounded-t-[36px] bg-cream px-5 pb-44 pt-7">
          <section>
            <h2 className="text-center font-display text-[20px] font-extrabold tracking-tight">
              Comment était le service ?
            </h2>
            <div
              className="mt-4 flex justify-center gap-1"
              role="radiogroup"
              aria-label="Note sur 5"
            >
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  role="radio"
                  aria-checked={rating === i}
                  aria-label={`${i} étoile${i > 1 ? "s" : ""}`}
                  onClick={() => setRating(i)}
                  className="grid size-[60px] place-items-center rounded-2xl transition active:scale-90"
                >
                  <Star
                    key={`${i}-${rating >= i}`}
                    className={cx(
                      "size-12 transition",
                      i <= rating
                        ? "animate-pop fill-amber text-amber drop-shadow-[0_4px_10px_rgb(255_181_71/0.6)]"
                        : "fill-sand text-sand",
                    )}
                    strokeWidth={1.2}
                  />
                </button>
              ))}
            </div>
            <p className="mt-1 h-6 text-center font-display text-[15px] font-bold text-ink">
              {MOODS[rating]}
            </p>
          </section>

          <section>
            <h2 className="font-display text-[17px] font-extrabold tracking-tight">
              Ce que vous avez aimé
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {QUALITIES.map((q, idx) => {
                const on = qualities.includes(q.key);
                const Icon = ICONS[q.key];
                return (
                  <button
                    key={q.key}
                    aria-pressed={on}
                    onClick={() =>
                      setQualities(
                        on
                          ? qualities.filter((x) => x !== q.key)
                          : [...qualities, q.key],
                      )
                    }
                    className={cx(
                      "flex min-h-14 items-center gap-2.5 rounded-2xl px-3.5 text-left font-display text-[14.5px] font-bold transition active:scale-[0.97]",
                      idx === 4 && "col-span-2",
                      on
                        ? "bg-ink text-white shadow-[3px_3px_0_0_#ffd43b]"
                        : "bg-paper text-ink shadow-card",
                    )}
                  >
                    <span
                      className={cx(
                        "grid size-8 place-items-center rounded-xl",
                        on && "bg-tomato text-black",
                      )}
                      style={
                        on
                          ? undefined
                          : {
                              color: qualityColor(q.key),
                              background: `${qualityColor(q.key)}26`,
                            }
                      }
                    >
                      <Icon className="size-[18px]" />
                    </span>
                    {q.label}
                    {on && (
                      <Check
                        className="ml-auto size-4 text-ink"
                        strokeWidth={3}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-[28px] bg-paper p-5 shadow-card">
            <h2 className="text-center font-display text-[15px] font-bold text-muted">
              Pourboire pour {emp.first_name}
            </h2>
            <p className="mt-1 text-center font-display text-[56px] font-extrabold leading-none tracking-tight tabular-nums">
              {tip === -1 ? (
                <span className="inline-flex items-baseline justify-center">
                  <input
                    autoFocus
                    inputMode="decimal"
                    value={custom}
                    onChange={(e) =>
                      setCustom(
                        e.target.value.replace(/[^\d.,]/g, "").slice(0, 6),
                      )
                    }
                    placeholder="0"
                    aria-label="Montant en euros"
                    className="w-[3.2ch] bg-transparent text-center outline-none placeholder:text-sand"
                    style={{ fontSize: "inherit" }}
                  />
                  <span>€</span>
                </span>
              ) : (
                euros(tipCents)
              )}
            </p>
            <div className="mt-5 grid grid-cols-5 gap-1.5">
              {[...TIPS, -1].map((t) => (
                <button
                  key={t}
                  aria-pressed={tip === t}
                  onClick={() => setTip(t)}
                  className={cx(
                    "min-h-12 rounded-2xl font-display text-[14px] font-bold transition active:scale-95",
                    tip === t
                      ? "bg-tomato text-black ring-[1.5px] ring-ink"
                      : "bg-cream text-ink",
                  )}
                >
                  {t === 0 ? "0 €" : t === -1 ? "Autre" : euros(t)}
                </button>
              ))}
            </div>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-muted">
              <Lock className="size-3.5" />{" "}
              {payments
                ? "Paiement sécurisé par Stripe (mode test)"
                : "Paiement par carte via Stripe (bientôt)"}
            </p>
          </section>

          <section>
            <h2 className="font-display text-[17px] font-extrabold tracking-tight">
              Un mot pour {emp.first_name}{" "}
              <span className="font-sans text-sm font-normal text-muted">
                (facultatif)
              </span>
            </h2>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder={`Merci ${emp.first_name}, …`}
              className="mt-3 w-full rounded-2xl bg-paper px-4 py-3.5 shadow-card outline-none placeholder:text-muted/60 focus:ring-2 focus:ring-ink"
            />
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              maxLength={40}
              placeholder="Votre prénom (facultatif)"
              className="mt-2 w-full rounded-2xl bg-paper px-4 py-3.5 shadow-card outline-none placeholder:text-muted/60 focus:ring-2 focus:ring-ink"
            />
            {canShare && (
              <label className="mt-3 flex cursor-pointer items-center gap-3 rounded-2xl bg-sage p-3.5 text-[14px]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="size-5 shrink-0 accent-[#3f6b45]"
                />
                <span>
                  J&apos;accepte que mon message soit affiché sur le profil
                  public de {emp.first_name}.
                </span>
              </label>
            )}
          </section>

          {error && (
            <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <p className="text-center text-[12px] leading-relaxed text-muted">
            Sans inscription · Les notes ne servent jamais seules à évaluer un
            salarié ·{" "}
            <Link href="/conditions" className="underline">
              Conditions
            </Link>
          </p>
        </div>
      </div>

      {/* ---------- Bouton fixe ---------- */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-sand/70 bg-paper/90 px-5 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl">
        <div className="mx-auto max-w-md">
          <Button
            variant="dark"
            className="h-14 w-full rounded-2xl text-[16px]"
            disabled={!rating || busy}
            onClick={send}
          >
            {busy ? (
              payments && tipCents >= 50 ? (
                "Ouverture du paiement…"
              ) : (
                "Envoi…"
              )
            ) : !rating ? (
              "Choisissez une note pour continuer"
            ) : (
              <>
                <Burst className="size-5 text-coral" />{" "}
                {payments && tipCents >= 50
                  ? "Envoyer et payer"
                  : "Envoyer mon merci"}
                {tipCents > 0
                  ? ` · ${euros(tipCents, tipCents % 100 !== 0)}`
                  : ""}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Confetti() {
  const colors = ["#ffffff", "#000000", "#fff3c4", "#141414", "#ffffff"];
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-[34%] -z-0"
      aria-hidden
    >
      {Array.from({ length: 26 }).map((_, i) => {
        const a = (i / 26) * Math.PI * 2;
        const d = 120 + (i % 4) * 40;
        return (
          <span
            key={i}
            className="absolute block size-2.5 rounded-[3px]"
            style={
              {
                background: colors[i % colors.length],
                "--dx": `${Math.cos(a) * d}px`,
                "--dy": `${Math.sin(a) * d}px`,
                animation: `burst 1.1s cubic-bezier(.2,.8,.3,1) ${i * 12}ms forwards`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}
