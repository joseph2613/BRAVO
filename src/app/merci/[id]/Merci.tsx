"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Lock, Star } from "lucide-react";
import { Avatar, Burst, Button, Logo, Spinner, cx } from "@/components/ui";
import { getEmployee, submitFeedback } from "@/lib/api";
import { euros } from "@/lib/format";
import { useSession } from "@/lib/session";
import { QUALITIES, type Employee, type Establishment } from "@/lib/types";

const MOODS = ["", "Peut mieux faire", "Correct", "Bien", "Très bien", "Exceptionnel !"];
const TIPS = [0, 500, 1000, 2000];

export default function Merci({ id }: { id: string }) {
  const { demo } = useSession();
  const [data, setData] = useState<{ employee: Employee | null; establishment: Establishment | null } | null>(null);
  const [rating, setRating] = useState(0);
  const [qualities, setQualities] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [clientName, setClientName] = useState("");
  const [tip, setTip] = useState<number>(500);
  const [custom, setCustom] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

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
          <h1 className="mt-4 font-display text-2xl font-semibold">Ce QR code n&apos;est plus actif</h1>
          <p className="mt-2 text-muted">Demandez à l&apos;équipe de vous en indiquer un autre.</p>
          <Link href="/" className="mt-6 inline-block font-semibold underline">Découvrir bravo</Link>
        </div>
      </div>
    );
  }

  const tipCents = tip === -1 ? Math.round((parseFloat(custom.replace(",", ".")) || 0) * 100) : tip;
  const canShare = rating >= 4 && message.trim().length > 0;

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await submitFeedback({
        employee_id: emp!.id,
        rating,
        qualities,
        message,
        client_name: clientName,
        tip_cents: Math.min(Math.max(tipCents, 0), 50000),
        public_consent: canShare && consent,
      });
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
      <div className="relative mx-auto grid min-h-dvh max-w-md content-center gap-6 overflow-hidden px-6 py-10 text-center">
        <Confetti />
        <div className="relative mx-auto">
          <Avatar name={`${emp.first_name} ${emp.last_name ?? ""}`} src={emp.photo_url} size={112} ring />
          <span className="absolute -bottom-1 -right-1 grid size-10 animate-pop place-items-center rounded-full bg-tomato text-white ring-4 ring-cream">
            <Check className="size-5" strokeWidth={3} />
          </span>
        </div>
        <div>
          <h1 className="font-display text-[40px] font-semibold leading-none">Merci !</h1>
          <p className="mt-3 text-[17px] text-ink/80">
            {emp.first_name} va recevoir votre bravo{tipCents > 0 && <> et votre pourboire de <b>{euros(tipCents, tipCents % 100 !== 0)}</b></>}.
          </p>
          {tipCents > 0 && (
            <p className="mx-auto mt-3 max-w-xs rounded-2xl bg-paper px-4 py-3 text-[13px] text-muted">
              {demo
                ? "Démo : aucun paiement n'est effectué."
                : "Le paiement en ligne (Stripe) arrive bientôt : votre pourboire est enregistré, aucun montant n'a été débité."}
            </p>
          )}
        </div>
        <div className="grid gap-2">
          <Link href="/inscription?role=membre">
            <Button className="w-full">Suivre {emp.first_name} sur bravo</Button>
          </Link>
          <Link href="/communaute">
            <Button variant="ghost" className="w-full">Voir la communauté</Button>
          </Link>
        </div>
        <p className="text-[12px] text-muted">Aucun compte n&apos;est nécessaire pour dire bravo.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-40">
      {/* ---------- En-tête ---------- */}
      <div className="relative isolate overflow-hidden rounded-b-[40px] bg-night px-6 pb-8 pt-5 text-center text-white">
        <div className="absolute -right-16 -top-20 -z-10 size-64 rounded-full bg-tomato/50 blur-3xl" />
        <div className="flex items-center justify-between">
          <Logo light />
          {est && <span className="rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-white/80">{est.name}</span>}
        </div>
        <div className="mt-6 inline-block animate-pop">
          <Avatar name={`${emp.first_name} ${emp.last_name ?? ""}`} src={emp.photo_url} size={96} />
        </div>
        <p className="mt-4 text-[14px] text-white/70">Vous venez d&apos;être servi par</p>
        <h1 className="font-display text-[44px] font-semibold leading-tight">{emp.first_name}</h1>
        <p className="text-[14px] text-white/60">
          {emp.job_title}
          {est?.city ? ` · ${est.city}` : ""}
        </p>
      </div>

      <div className="grid gap-7 px-5 pt-7">
        {/* ---------- Note ---------- */}
        <section>
          <h2 className="text-center font-display text-xl font-semibold">Comment était le service ?</h2>
          <div className="mt-4 flex justify-center gap-1.5" role="radiogroup" aria-label="Note sur 5">
            {[1, 2, 3, 4, 5].map((i) => (
              <button
                key={i}
                role="radio"
                aria-checked={rating === i}
                aria-label={`${i} étoile${i > 1 ? "s" : ""}`}
                onClick={() => setRating(i)}
                className="grid size-14 place-items-center rounded-2xl transition active:scale-90"
              >
                <Star
                  key={`${i}-${rating >= i}`}
                  className={cx(
                    "size-11 transition",
                    i <= rating ? "animate-pop fill-tomato text-tomato" : "fill-sand/40 text-sand",
                  )}
                  strokeWidth={1.5}
                />
              </button>
            ))}
          </div>
          <p className="mt-1 h-6 text-center text-[15px] font-semibold text-tomato">{MOODS[rating]}</p>
        </section>

        {/* ---------- Qualités ---------- */}
        <section>
          <h2 className="font-display text-lg font-semibold">Qu&apos;avez-vous apprécié ?</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUALITIES.map((q) => {
              const on = qualities.includes(q.key);
              return (
                <button
                  key={q.key}
                  aria-pressed={on}
                  onClick={() => setQualities(on ? qualities.filter((x) => x !== q.key) : [...qualities, q.key])}
                  className={cx(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium transition active:scale-95",
                    on ? "border-night bg-night text-white" : "border-sand bg-paper text-ink/80",
                  )}
                >
                  {on && <Check className="size-4 text-coral" strokeWidth={3} />}
                  {q.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* ---------- Message ---------- */}
        <section>
          <h2 className="font-display text-lg font-semibold">
            Un mot pour {emp.first_name} ? <span className="text-sm font-normal text-muted">(facultatif)</span>
          </h2>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder={`Merci ${emp.first_name}, …`}
            className="mt-3 w-full rounded-3xl border border-sand bg-paper px-4 py-3 outline-none placeholder:text-muted/60 focus:border-ink"
          />
          <input
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            maxLength={40}
            placeholder="Votre prénom (facultatif)"
            className="mt-2 w-full rounded-full border border-sand bg-paper px-4 py-3 outline-none placeholder:text-muted/60 focus:border-ink"
          />
          {canShare && (
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-2xl bg-sage/70 p-3 text-[14px]">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 size-5 accent-[#4f6b4a]"
              />
              <span>J&apos;accepte que mon message soit affiché sur le profil public de {emp.first_name}.</span>
            </label>
          )}
        </section>

        {/* ---------- Pourboire ---------- */}
        <section>
          <h2 className="font-display text-lg font-semibold">Laisser un pourboire</h2>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {TIPS.map((t) => (
              <button
                key={t}
                aria-pressed={tip === t}
                onClick={() => setTip(t)}
                className={cx(
                  "min-h-14 rounded-2xl border text-[16px] font-semibold transition active:scale-95",
                  tip === t ? "border-tomato bg-tomato text-white shadow-[0_8px_20px_-10px_rgb(214_63_41/0.8)]" : "border-sand bg-paper",
                )}
              >
                {t === 0 ? <span className="text-[13px]">Pas cette fois</span> : euros(t)}
              </button>
            ))}
          </div>
          <button
            aria-pressed={tip === -1}
            onClick={() => setTip(-1)}
            className={cx(
              "mt-2 flex min-h-12 w-full items-center gap-2 rounded-2xl border px-4 text-left transition",
              tip === -1 ? "border-tomato bg-blush" : "border-sand bg-paper",
            )}
          >
            <span className="font-semibold">Autre montant</span>
            {tip === -1 && (
              <span className="ml-auto flex items-center gap-1">
                <input
                  autoFocus
                  inputMode="decimal"
                  value={custom}
                  onChange={(e) => setCustom(e.target.value.replace(/[^\d.,]/g, ""))}
                  placeholder="0"
                  aria-label="Montant en euros"
                  className="w-20 rounded-xl border border-sand bg-paper px-2 py-1.5 text-right outline-none"
                />
                €
              </span>
            )}
          </button>
          <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-muted">
            <Lock className="size-3.5" /> Paiement par carte via Stripe (bientôt). Votre pourboire est destiné à {emp.first_name}.
          </p>
        </section>

        {error && <p className="rounded-2xl bg-blush px-4 py-3 text-sm text-tomato-dark">{error}</p>}
        <p className="text-center text-[12px] text-muted">
          Sans inscription · Les notes ne servent jamais seules à évaluer un salarié ·{" "}
          <Link href="/conditions" className="underline">Conditions</Link>
        </p>
      </div>

      {/* ---------- Bouton fixe ---------- */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-cream via-cream to-cream/0 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-6">
        <div className="mx-auto max-w-md">
          <Button className="h-14 w-full text-[16px]" disabled={!rating || busy} onClick={send}>
            {busy
              ? "Envoi…"
              : !rating
                ? "Choisissez une note"
                : tipCents > 0
                  ? `Envoyer mon bravo · ${euros(tipCents, tipCents % 100 !== 0)}`
                  : "Envoyer mon bravo"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Confetti() {
  const colors = ["#d63f29", "#ff8a6f", "#f3c67a", "#4f6b4a", "#1c1814"];
  return (
    <div className="pointer-events-none absolute left-1/2 top-[34%] -z-0" aria-hidden>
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
