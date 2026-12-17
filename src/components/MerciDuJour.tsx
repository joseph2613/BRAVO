"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Avatar, HapicyMark, Stars } from "./ui";
import { listPublicReviews } from "@/lib/api";
import type { Employee, PublicReview } from "@/lib/types";

type Person = Employee & { establishment_name: string };

/** Chaque jour, une personne de la salle mise à l'honneur avec son plus beau retour client. */
export function MerciDuJour({ people }: { people: Person[] }) {
  const [pick, setPick] = useState<{ person: Person; review: PublicReview } | null>(null);

  useEffect(() => {
    if (!people.length) return;
    let alive = true;
    (async () => {
      const day = Math.floor(Date.now() / 86_400_000);
      for (let k = 0; k < people.length; k++) {
        const person = people[(day + k) % people.length];
        const reviews = await listPublicReviews(person.id);
        const review = reviews.find((r) => r.rating === 5 && r.message) ?? reviews[0];
        if (review) {
          if (alive) setPick({ person, review });
          return;
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [people]);

  if (!pick) return null;
  const { person, review } = pick;
  const date = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      aria-label="Merci du jour"
      className="mx-3 mt-2 min-w-0 rounded-3xl bg-paper p-4 shadow-card sm:mx-0"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex -rotate-2 items-center gap-1.5 rounded-md bg-tomato px-2.5 py-1 font-display text-[12px] font-extrabold text-black ring-[1.5px] ring-ink">
          <HapicyMark plain className="size-4" /> Merci du jour
        </span>
        <span className="text-[12px] capitalize text-muted">{date}</span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Avatar name={`${person.first_name} ${person.last_name ?? ""}`} src={person.photo_url} size={52} story />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-display text-[17px] font-extrabold">{person.first_name}</p>
          <p className="truncate text-[13px] text-muted">
            {person.job_title} · {person.establishment_name}
          </p>
        </div>
        <Stars value={review.rating} size={13} />
      </div>
      {review.message && <p className="mt-3 text-pretty font-display text-[17px] font-bold leading-snug">« {review.message} »</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Link href={`/profil/${person.id}`} className="grid min-h-11 place-items-center rounded-2xl font-display text-[14px] font-bold ring-[1.5px] ring-ink transition active:scale-95">
          Son profil
        </Link>
        <Link href={`/merci/${person.id}`} className="grid min-h-11 place-items-center rounded-2xl bg-ink font-display text-[14px] font-bold text-white shadow-[3px_3px_0_0_#ffd43b] transition active:scale-95">
          Dire merci à {person.first_name}
        </Link>
      </div>
    </motion.section>
  );
}
