"use client";

import { useState } from "react";
import { EyeOff, Flag, Quote } from "lucide-react";
import { Stars, cx } from "./ui";
import { euros, timeAgo } from "@/lib/format";
import { qualityLabel, type Feedback, type PublicReview } from "@/lib/types";
import { report, setFeedbackHidden } from "@/lib/api";

export function ReviewCard({
  r,
  showPrivate = false,
  canHide = false,
  employeeName,
}: {
  r: PublicReview | Feedback;
  showPrivate?: boolean;
  canHide?: boolean;
  employeeName?: string;
}) {
  const full = r as Feedback;
  const [hidden, setHidden] = useState(full.hidden ?? false);
  const [reported, setReported] = useState(false);
  return (
    <article className={cx("rounded-3xl bg-paper p-4 shadow-card", hidden && "opacity-55")}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Stars value={r.rating} />
          {employeeName && <span className="text-[13px] font-semibold">pour {employeeName}</span>}
        </div>
        <span className="text-[12px] text-muted">{timeAgo(r.created_at)}</span>
      </div>
      {r.message && (
        <p className="mt-2.5 flex gap-2 text-[15px] leading-relaxed">
          <Quote className="mt-1 size-4 shrink-0 text-ink" />
          {r.message}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {r.qualities.map((q) => (
          <span key={q} className="rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ring-ink">
            {qualityLabel(q)}
          </span>
        ))}
        <span className="ml-auto text-[12px] text-muted">{r.client_name ?? "Client anonyme"}</span>
      </div>
      {showPrivate && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sand/60 pt-3 text-[12px]">
          <span className={cx("rounded-full px-2 py-0.5 font-semibold", full.public_consent ? "bg-sage text-moss" : "bg-cream text-muted")}>
            {full.public_consent ? "Public (accord du client)" : "Privé"}
          </span>
          {full.tip_cents > 0 && (
            <span
              className={cx(
                "rounded-full px-2 py-0.5 font-semibold tabular-nums",
                full.tip_status === "paid" ? "bg-tomato text-black" : "bg-cream text-muted",
              )}
            >
              Pourboire {euros(full.tip_cents, full.tip_cents % 100 !== 0)} ·{" "}
              {full.tip_status === "paid" ? "payé" : full.tip_status === "failed" ? "échoué" : "non payé"}
            </span>
          )}
          {hidden && <span className="rounded-full bg-blush px-2 py-0.5 font-semibold text-ink">Masqué</span>}
          <span className="ml-auto flex gap-1">
            {canHide && (
              <button
                onClick={async () => {
                  await setFeedbackHidden(r.id, !hidden);
                  setHidden(!hidden);
                }}
                className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 font-medium text-muted hover:bg-cream"
              >
                <EyeOff className="size-3.5" /> {hidden ? "Réafficher" : "Masquer"}
              </button>
            )}
            {r.message && (
              <button
                disabled={reported}
                onClick={async () => {
                  await report({ feedbackId: r.id }, "Commentaire signalé depuis l'espace pro");
                  setReported(true);
                }}
                className="inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 font-medium text-muted hover:bg-cream disabled:text-moss"
              >
                <Flag className="size-3.5" /> {reported ? "Signalé, merci" : "Signaler"}
              </button>
            )}
          </span>
        </div>
      )}
    </article>
  );
}
