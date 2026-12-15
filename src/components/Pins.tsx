"use client";

import { useState } from "react";
import { Award, Crown, Heart, Lightbulb, Lock, Smile, Sparkles, Star, Zap, type LucideIcon } from "lucide-react";
import { cx } from "./ui";

type Rv = { rating: number; qualities: string[] };
type Pin = { key: string; label: string; hint: string; icon: LucideIcon; earned: boolean };

/** Les pin's à collectionner : des récompenses façon années 80, jamais un classement. */
export function computePins(reviews: Rv[], startedAt: string | null): Pin[] {
  const n = reviews.length;
  const share = (q: string) => (n ? reviews.filter((r) => r.qualities.includes(q)).length / n : 0);
  const avg = n ? reviews.reduce((s, r) => s + r.rating, 0) / n : 0;
  const years = startedAt ? (Date.now() - new Date(startedAt).getTime()) / (365.25 * 86_400_000) : 0;
  return [
    { key: "premier", label: "Premier merci", hint: "Recevoir son premier merci", icon: Smile, earned: n >= 1 },
    { key: "dix", label: "10 mercis", hint: "Recevoir 10 mercis", icon: Heart, earned: n >= 10 },
    { key: "cinquante", label: "50 mercis", hint: "Recevoir 50 mercis", icon: Sparkles, earned: n >= 50 },
    { key: "sourire", label: "Sourire d'or", hint: "Le sourire cité dans 4 retours sur 10", icon: Smile, earned: n >= 5 && share("sourire") >= 0.4 },
    { key: "conseil", label: "As du conseil", hint: "Le conseil cité dans 4 retours sur 10", icon: Lightbulb, earned: n >= 5 && share("conseil") >= 0.4 },
    { key: "eclair", label: "Éclair", hint: "La rapidité citée dans 4 retours sur 10", icon: Zap, earned: n >= 5 && share("rapidite") >= 0.4 },
    { key: "etoiles", label: "5 étoiles", hint: "Moyenne de 4,8 ou plus sur 10 retours", icon: Star, earned: n >= 10 && avg >= 4.8 },
    { key: "fidele", label: "Fidèle", hint: "Un an dans la maison", icon: Award, earned: years >= 1 },
    { key: "pilier", label: "Pilier", hint: "Deux ans dans la maison", icon: Crown, earned: years >= 2 },
  ];
}

export function PinsShelf({ pins, name }: { pins: Pin[]; name: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const earned = pins.filter((p) => p.earned).length;
  const sorted = [...pins].sort((a, b) => Number(b.earned) - Number(a.earned));
  const current = pins.find((p) => p.key === open);
  return (
    <section aria-label={`Les pin's de ${name}`} className="mt-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-[17px] font-extrabold">Ses pin&apos;s</h2>
        <span className="text-[12.5px] text-muted tabular-nums">
          {earned} / {pins.length}
        </span>
      </div>
      <div className="no-scrollbar -mx-4 mt-2 flex gap-3 overflow-x-auto px-4 pb-2 pt-1">
        {sorted.map((p, i) => (
          <button
            key={p.key}
            onClick={() => setOpen(open === p.key ? null : p.key)}
            aria-pressed={open === p.key}
            aria-label={`${p.label}${p.earned ? "" : " (à débloquer)"}`}
            className="flex w-[70px] shrink-0 flex-col items-center gap-1.5"
          >
            <span
              className={cx(
                "grid size-[60px] place-items-center rounded-full transition active:scale-95",
                p.earned ? "bg-ink shadow-[2px_3px_0_0_#ffd43b]" : "border-2 border-dashed border-sand bg-paper",
                p.earned && (i % 2 ? "rotate-6" : "-rotate-6"),
              )}
            >
              {p.earned ? (
                <span className="grid size-[48px] place-items-center rounded-full bg-tomato ring-[3px] ring-white">
                  <p.icon className="size-6 text-ink" strokeWidth={2.4} />
                </span>
              ) : (
                <Lock className="size-5 text-muted" />
              )}
            </span>
            <span className={cx("w-full truncate text-center text-[11.5px] font-semibold", !p.earned && "text-muted")}>{p.label}</span>
          </button>
        ))}
      </div>
      {current && (
        <p className="rounded-2xl bg-cream px-3.5 py-2.5 text-[13px] ring-1 ring-sand">
          <b className="font-display">{current.label}</b> · {current.hint}
          {current.earned ? " · obtenu !" : " · pas encore obtenu"}
        </p>
      )}
    </section>
  );
}
