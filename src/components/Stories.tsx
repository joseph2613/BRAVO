"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Heart, X } from "lucide-react";
import { Avatar, Stars } from "./ui";
import { listPublicReviews } from "@/lib/api";
import { colorFor, qualityColor } from "@/lib/colors";
import { qualityLabel, type Employee, type PublicReview } from "@/lib/types";

type Person = Employee & { establishment_name: string };
const DURATION = 5000;

/** Visionneuse plein écran façon "stories" : un serveur par écran, avec son plus beau retour client. */
export function StoryViewer({ people, start, onClose }: { people: Person[]; start: number; onClose: () => void }) {
  const [index, setIndex] = useState(start);
  const [paused, setPaused] = useState(false);
  const [reviews, setReviews] = useState<Record<string, PublicReview[]>>({});
  const person = people[index];

  const next = useCallback(() => (index < people.length - 1 ? setIndex(index + 1) : onClose()), [index, people.length, onClose]);
  const prev = () => setIndex(Math.max(0, index - 1));

  useEffect(() => {
    if (!person || reviews[person.id]) return;
    listPublicReviews(person.id).then((r) => setReviews((all) => ({ ...all, [person.id]: r })));
  }, [person, reviews]);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(next, DURATION);
    return () => clearTimeout(t);
  }, [index, paused, next]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [next, onClose]);

  if (!person) return null;
  const list = reviews[person.id] ?? [];
  const best = list[0];
  const name = `${person.first_name} ${person.last_name ?? ""}`.trim();

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      role="dialog"
      aria-modal
      aria-label={`Story de ${person.first_name}`}
    >
      <motion.div
        className="relative mx-auto flex h-dvh max-w-md flex-col overflow-hidden bg-night text-white sm:my-4 sm:h-[calc(100dvh-2rem)] sm:rounded-3xl"
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
      >
        {/* fond */}
        <div
          className="pointer-events-none absolute inset-0 transition-[background] duration-500"
          style={{ background: `radial-gradient(circle at 50% 30%, ${colorFor(person.id)}55, transparent 65%)` }}
        />

        {/* barres de progression */}
        <div className="relative z-10 flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]">
          {people.map((p, i) => (
            <div key={p.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
              {i < index && <div className="h-full w-full bg-white" />}
              {i === index && (
                <div
                  key={`${p.id}-${index}`}
                  className="h-full w-full origin-left bg-white"
                  style={{
                    animation: `story-progress ${DURATION}ms linear forwards`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* en-tête */}
        <div className="relative z-10 flex items-center gap-3 px-4 pt-3">
          <Avatar name={name} src={person.photo_url} size={36} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-display text-[14px] font-bold">{person.first_name}</p>
            <p className="truncate text-[12px] text-white/65">
              {person.job_title} · {person.establishment_name}
            </p>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="grid size-10 place-items-center rounded-full hover:bg-white/10">
            <X className="size-6" />
          </button>
        </div>

        {/* contenu */}
        <AnimatePresence mode="wait">
          <motion.div
            key={person.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative z-10 flex flex-1 flex-col items-center justify-center px-7 text-center"
          >
            <Avatar name={name} src={person.photo_url} size={120} story />
            <h2 className="mt-5 text-balance font-display text-[34px] font-extrabold leading-tight">{person.first_name}</h2>
            {best ? (
              <>
                <div className="mt-6">
                  <Stars value={best.rating} size={20} />
                </div>
                <p className="mt-4 text-balance font-display text-[24px] font-extrabold leading-snug">« {best.message} »</p>
                <p className="mt-3 text-[13px] text-white/70">{best.client_name ?? "Un client"} · avis partagé avec son accord</p>
                <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                  {best.qualities.map((q) => (
                    <span key={q} className="rounded-full px-3 py-1 text-[12.5px] font-bold text-black" style={{ background: qualityColor(q) }}>
                      {qualityLabel(q)}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-4 text-pretty text-[16px] text-white/75">
                {list.length === 0 ? "Soyez le premier à remercier " + person.first_name + " !" : ""}
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        {/* zones tactiles : gauche = précédent, droite = suivant, appui long = pause */}
        <button
          aria-label="Story précédente"
          className="absolute inset-y-24 left-0 z-0 w-1/3"
          onClick={prev}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        />
        <button
          aria-label="Story suivante"
          className="absolute inset-y-24 right-0 z-0 w-2/3"
          onClick={next}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        />

        {/* actions */}
        <div className="relative z-10 grid grid-cols-2 gap-2 px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          <Link
            href={`/profil/${person.id}`}
            className="grid min-h-12 place-items-center rounded-2xl bg-white/15 font-display text-[15px] font-bold transition active:scale-95"
          >
            Voir le profil
          </Link>
          <Link
            href={`/merci/${person.id}`}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white font-display text-[15px] font-bold text-black transition active:scale-95"
          >
            <Heart className="size-4 fill-tomato text-tomato" /> Dire merci
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}
