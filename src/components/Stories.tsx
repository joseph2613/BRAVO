"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Film, ImagePlus, Plus, Trash2, Type, X } from "lucide-react";
import { Avatar, Button, HapicyMark, Sheet, Stars, cx } from "./ui";
import { AutoVideo, MediaImage } from "./Media";
import {
  createStory,
  deleteStory,
  getEmployeeForProfile,
  getOwnedEstablishment,
  listPublicReviews,
  listStories,
  uploadMedia,
} from "@/lib/api";
import { MAX_VIDEO_MB, MAX_VIDEO_SECONDS, videoDuration } from "@/lib/media";
import { timeAgo } from "@/lib/format";
import { canPublish, qualityLabel, type Employee, type Profile, type PublicReview, type Story, type StoryBg } from "@/lib/types";

type Person = Employee & { establishment_name: string };

type Slide =
  | { id: string; kind: "story"; story: Story }
  | { id: string; kind: "merci"; employee: Person };

export type StoryGroup = {
  key: string;
  name: string;
  avatar: string | null;
  subtitle: string;
  /** cartes "merci" : les plus beaux avis d'un serveur */
  merci?: Person;
  slides: Slide[];
  mine: boolean;
};

const DURATION = 5000;
const SEEN_KEY = "hapicy-seen-stories";

const BG: Record<StoryBg, string> = {
  jaune: "bg-tomato text-black",
  noir: "bg-ink text-white",
  blanc: "bg-cream text-ink",
};

function readSeen(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Rangée de stories en haut du fil                                    */
/* ------------------------------------------------------------------ */
export function StoryRow({ me, people }: { me: Profile | null; people: Person[] }) {
  const [stories, setStories] = useState<Story[]>([]);
  const [seen, setSeen] = useState<string[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [composer, setComposer] = useState(false);

  const load = useCallback(() => {
    listStories().then(setStories);
  }, []);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture du stockage local au montage
    setSeen(readSeen());
  }, [load]);

  const groups = useMemo<StoryGroup[]>(() => {
    const byAuthor = new Map<string, StoryGroup>();
    for (const s of stories) {
      const isPlace = s.author.role === "restaurateur" && s.establishment;
      const g = byAuthor.get(s.author.id) ?? {
        key: s.author.id,
        name: isPlace ? s.establishment!.name : s.author.display_name,
        avatar: s.author.avatar_url,
        subtitle: s.establishment ? (isPlace ? s.establishment.city ?? "" : s.establishment.name) : "",
        slides: [],
        mine: s.author.id === me?.id,
      };
      g.slides.push({ id: s.id, kind: "story", story: s });
      byAuthor.set(s.author.id, g);
    }
    const fromStories = [...byAuthor.values()];
    const mine = fromStories.filter((g) => g.mine);
    const others = fromStories
      .filter((g) => !g.mine)
      .sort((a, b) => Number(a.slides.every((x) => seen.includes(x.id))) - Number(b.slides.every((x) => seen.includes(x.id))));
    const merci: StoryGroup[] = people.map((p) => ({
      key: `merci-${p.id}`,
      name: p.first_name,
      avatar: p.photo_url,
      subtitle: `${p.job_title} · ${p.establishment_name}`,
      merci: p,
      slides: [{ id: `merci-${p.id}`, kind: "merci", employee: p }],
      mine: false,
    }));
    return [...mine, ...others, ...merci];
  }, [stories, people, me?.id, seen]);

  function markSeen(ids: string[]) {
    const next = [...new Set([...readSeen(), ...ids])].slice(-300);
    localStorage.setItem(SEEN_KEY, JSON.stringify(next));
    setSeen(next);
  }

  const publisher = !!me && canPublish(me.role);
  const myIndex = groups.findIndex((g) => g.mine);

  return (
    <>
      <section aria-label="Stories" className="no-scrollbar flex gap-3 overflow-x-auto px-4 pb-4 pt-5">
        {publisher && (
          <div className="relative shrink-0">
            <button
              onClick={() => (myIndex >= 0 ? setOpen(myIndex) : setComposer(true))}
              aria-label={myIndex >= 0 ? "Voir ma story" : "Créer une story"}
              className="block transition active:scale-95"
            >
              <Polaroid name="Ma story" avatarName={me!.display_name} avatar={me!.avatar_url} fresh={myIndex >= 0} tilt={-2} dashed={myIndex < 0} />
            </button>
            <button
              onClick={() => setComposer(true)}
              aria-label="Ajouter à ma story"
              className="absolute -right-1.5 top-[62px] grid size-7 place-items-center rounded-full bg-tomato text-black ring-2 ring-ink transition active:scale-90"
            >
              <Plus className="size-4" strokeWidth={3} />
            </button>
          </div>
        )}
        {groups.map((g, i) =>
          g.mine ? null : (
            <button
              key={g.key}
              onClick={() => setOpen(i)}
              aria-label={g.merci ? `Voir les mercis de ${g.name}` : `Voir la story de ${g.name}`}
              className="block shrink-0 transition active:scale-95"
            >
              <Polaroid
                name={g.name}
                avatarName={g.name}
                avatar={g.avatar}
                fresh={!g.slides.every((s) => seen.includes(s.id))}
                tilt={i % 3 === 0 ? 2 : i % 3 === 1 ? -1.5 : 1}
                merci={!!g.merci}
              />
            </button>
          ),
        )}
      </section>

      <AnimatePresence>
        {open !== null && groups[open] && (
          <StoryViewer
            groups={groups}
            start={open}
            me={me}
            onSeen={(id) => markSeen([id])}
            onDeleted={load}
            onClose={() => setOpen(null)}
          />
        )}
      </AnimatePresence>

      {publisher && (
        <StoryComposer
          open={composer}
          me={me!}
          onClose={() => setComposer(false)}
          onPosted={() => {
            setComposer(false);
            load();
          }}
        />
      )}
    </>
  );
}

/** Une story = une petite photo instantanée. Le ruban jaune signale ce qui n'a pas encore été vu. */
function Polaroid({
  name,
  avatarName,
  avatar,
  fresh,
  tilt,
  merci,
  dashed,
}: {
  name: string;
  avatarName: string;
  avatar: string | null;
  fresh: boolean;
  tilt: number;
  merci?: boolean;
  dashed?: boolean;
}) {
  return (
    <span
      className={cx(
        "relative flex w-[78px] flex-col items-center rounded-[10px] bg-paper px-1.5 pb-1.5 pt-1.5",
        dashed ? "border-[1.5px] border-dashed border-ink/40" : "shadow-[0_0_0_1.5px_#111,2px_2px_0_0_#111]",
        !fresh && !dashed && "opacity-60",
      )}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      {fresh && <span aria-hidden className="absolute -top-2 left-1/2 h-3.5 w-9 -translate-x-1/2 -rotate-3 bg-tomato/90 ring-1 ring-ink/20" />}
      <span className="grid h-[66px] w-full place-items-center overflow-hidden rounded-md bg-cream">
        <Avatar name={avatarName} src={avatar} size={48} />
      </span>
      <span className="mt-1 flex w-full items-center justify-center gap-0.5 truncate font-display text-[11.5px] font-bold">
        {merci && <HapicyMark plain className="size-3 shrink-0" />}
        <span className="truncate">{name}</span>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Visionneuse plein écran                                             */
/* ------------------------------------------------------------------ */
export function StoryViewer({
  groups,
  start,
  me,
  onClose,
  onSeen,
  onDeleted,
}: {
  groups: StoryGroup[];
  start: number;
  me: Profile | null;
  onClose: () => void;
  onSeen?: (id: string) => void;
  onDeleted?: () => void;
}) {
  const [g, setG] = useState(start);
  const [s, setS] = useState(0);
  const [paused, setPaused] = useState(false);
  const [duration, setDuration] = useState(DURATION);
  const [reviews, setReviews] = useState<Record<string, PublicReview[]>>({});
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);

  const group = groups[g];
  const slide = group?.slides[s];

  const next = useCallback(() => {
    if (!group) return;
    if (s < group.slides.length - 1) setS(s + 1);
    else if (g < groups.length - 1) {
      setG(g + 1);
      setS(0);
    } else onClose();
  }, [g, s, group, groups.length, onClose]);

  const prev = useCallback(() => {
    if (s > 0) setS(s - 1);
    else if (g > 0) {
      setG(g - 1);
      setS(0);
    }
  }, [g, s]);

  // durée de la diapo : 5 s, ou la durée de la vidéo
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- on repart de la durée par défaut à chaque diapo
    setDuration(DURATION);
    if (slide) onSeen?.(slide.id);
  }, [slide, onSeen]);

  useEffect(() => {
    if (!slide || slide.kind !== "merci" || reviews[slide.employee.id]) return;
    listPublicReviews(slide.employee.id).then((r) => setReviews((all) => ({ ...all, [slide.employee.id]: r })));
  }, [slide, reviews]);

  const isVideo = slide?.kind === "story" && slide.story.media_type === "video";
  useEffect(() => {
    if (paused || isVideo) return;
    const t = setTimeout(next, duration);
    return () => clearTimeout(t);
  }, [g, s, paused, next, duration, isVideo]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [next, prev, onClose]);

  if (!group || !slide) return null;

  const story = slide.kind === "story" ? slide.story : null;
  const dark = !story || story.media_type !== "text" || story.bg === "noir";
  const best = slide.kind === "merci" ? (reviews[slide.employee.id] ?? [])[0] : null;

  function press() {
    held.current = false;
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 180);
  }
  function release(action: () => void) {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    setPaused(false);
    if (!held.current) action();
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      role="dialog"
      aria-modal
      aria-label={`Story de ${group.name}`}
    >
      <motion.div
        className={cx(
          "relative mx-auto flex h-dvh max-w-md flex-col overflow-hidden sm:my-4 sm:h-[calc(100dvh-2rem)] sm:rounded-3xl",
          story?.media_type === "text" ? BG[story.bg] : "bg-ink text-white",
        )}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
      >
        {/* ---------- contenu ---------- */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute inset-0"
          >
            {story?.media_type === "image" && story.media_url && <MediaImage src={story.media_url} className="size-full" />}
            {story?.media_type === "video" && story.media_url && (
              <AutoVideo
                src={story.media_url}
                className="size-full"
                loop={false}
                autoplayWhenVisible={false}
                paused={paused}
                muted={false}
                onDuration={(d) => d > 0 && setDuration(d * 1000)}
                onEnded={next}
              />
            )}
            {story?.media_type === "text" && (
              <div className="grid size-full place-items-center px-8">
                <p className="text-balance text-center font-display text-[34px] font-extrabold leading-[1.15]">{story.body}</p>
              </div>
            )}
            {slide.kind === "merci" && (
              <div className="flex size-full flex-col items-center justify-center px-7 text-center">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgb(255_212_59/0.18),transparent_65%)]" />
                <span className="relative rounded-full bg-tomato px-3 py-1 font-display text-[12px] font-bold text-black">Carte merci</span>
                <div className="relative mt-5">
                  <Avatar name={`${slide.employee.first_name} ${slide.employee.last_name ?? ""}`} src={slide.employee.photo_url} size={112} story />
                </div>
                <h2 className="relative mt-4 text-balance font-display text-[34px] font-extrabold leading-tight">{slide.employee.first_name}</h2>
                {best ? (
                  <>
                    <div className="relative mt-5">
                      <Stars value={best.rating} size={20} />
                    </div>
                    <p className="relative mt-4 text-balance font-display text-[24px] font-extrabold leading-snug">« {best.message} »</p>
                    <p className="relative mt-3 text-[13px] text-white/70">{best.client_name ?? "Un client"} · avis partagé avec son accord</p>
                    <div className="relative mt-5 flex flex-wrap justify-center gap-1.5">
                      {best.qualities.map((q) => (
                        <span key={q} className="rounded-full bg-white px-3 py-1 text-[12.5px] font-bold text-black">
                          {qualityLabel(q)}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="relative mt-4 text-pretty text-[16px] text-white/75">
                    {reviews[slide.employee.id] ? `Soyez le premier à remercier ${slide.employee.first_name} !` : ""}
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* voile pour lire l'en-tête sur les photos et vidéos */}
        {story && story.media_type !== "text" && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/55 to-transparent" />
        )}

        {/* ---------- barres de progression ---------- */}
        <div className="relative z-10 flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]">
          {group.slides.map((x, i) => (
            <div key={x.id} className={cx("h-[3px] flex-1 overflow-hidden rounded-full", dark ? "bg-white/30" : "bg-black/15")}>
              {i < s && <div className={cx("h-full w-full", dark ? "bg-white" : "bg-black")} />}
              {i === s && (
                <div
                  key={`${x.id}-${duration}`}
                  className={cx("h-full w-full origin-left", dark ? "bg-white" : "bg-black")}
                  style={{
                    animation: `story-progress ${duration}ms linear forwards`,
                    animationPlayState: paused ? "paused" : "running",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* ---------- en-tête ---------- */}
        <div className="relative z-10 flex items-center gap-3 px-4 pt-3">
          <Avatar name={group.name} src={group.avatar} size={36} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-display text-[14px] font-bold">
              {group.name}
              {story && <span className="font-sans text-[12px] font-normal opacity-70"> · {timeAgo(story.created_at)}</span>}
            </p>
            {group.subtitle && <p className="truncate text-[12px] opacity-70">{group.subtitle}</p>}
          </div>
          {story && me && story.author.id === me.id && (
            <button
              onClick={async () => {
                await deleteStory(me.id, story.id);
                onDeleted?.();
                onClose();
              }}
              aria-label="Supprimer cette story"
              className="grid size-10 place-items-center rounded-full hover:bg-white/10"
            >
              <Trash2 className="size-5" />
            </button>
          )}
          <button onClick={onClose} aria-label="Fermer" className="grid size-10 place-items-center rounded-full hover:bg-white/10">
            <X className="size-6" />
          </button>
        </div>

        {/* zones tactiles : gauche = précédent, droite = suivant, appui long = pause */}
        <button
          aria-label="Story précédente"
          className="absolute inset-y-24 left-0 z-[5] w-1/3"
          onPointerDown={press}
          onPointerUp={() => release(prev)}
          onPointerLeave={() => holdTimer.current && clearTimeout(holdTimer.current)}
        />
        <button
          aria-label="Story suivante"
          className="absolute inset-y-24 right-0 z-[5] w-2/3"
          onPointerDown={press}
          onPointerUp={() => release(next)}
          onPointerLeave={() => holdTimer.current && clearTimeout(holdTimer.current)}
        />

        <div className="flex-1" />

        {/* légende */}
        {story && story.media_type !== "text" && story.body && (
          <p className="relative z-10 mx-4 mb-3 self-start rounded-2xl bg-white px-3.5 py-2 font-display text-[16px] font-bold text-black shadow-[3px_3px_0_0_#ffd43b]">
            {story.body}
          </p>
        )}

        {/* ---------- actions ---------- */}
        {slide.kind === "merci" && (
          <div className="relative z-10 grid grid-cols-2 gap-2 px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
            <Link
              href={`/profil/${slide.employee.id}`}
              className="grid min-h-12 place-items-center rounded-2xl bg-white/15 font-display text-[15px] font-bold transition active:scale-95"
            >
              Voir le profil
            </Link>
            <Link
              href={`/merci/${slide.employee.id}`}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-tomato font-display text-[15px] font-bold text-black transition active:scale-95"
            >
              <HapicyMark plain className="size-5" /> Dire merci
            </Link>
          </div>
        )}
        {story && <div className="pb-[max(16px,env(safe-area-inset-bottom))]" />}
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Créer une story                                                     */
/* ------------------------------------------------------------------ */
export function StoryComposer({ open, me, onClose, onPosted }: { open: boolean; me: Profile; onClose: () => void; onPosted: () => void }) {
  const [mode, setMode] = useState<"media" | "text">("media");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [bg, setBg] = useState<StoryBg>("jaune");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const isVideo = !!file?.type.startsWith("video");

  async function pick(f: File | null) {
    setError(null);
    if (f && f.type.startsWith("video")) {
      if (f.size > MAX_VIDEO_MB * 1024 * 1024) return setError(`Vidéo trop lourde (${MAX_VIDEO_MB} Mo maximum).`);
      const d = await videoDuration(f);
      if (d > MAX_VIDEO_SECONDS + 0.5) return setError(`Vidéo trop longue : ${MAX_VIDEO_SECONDS} secondes maximum.`);
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      let establishment_id: string | null = null;
      if (me.role === "restaurateur") establishment_id = (await getOwnedEstablishment(me.id))?.id ?? null;
      else establishment_id = (await getEmployeeForProfile(me.id))?.establishment_id ?? null;
      if (mode === "text") {
        await createStory(me.id, { media_type: "text", media_url: null, body: body.trim(), bg, establishment_id });
      } else if (file) {
        const url = await uploadMedia(me.id, file);
        await createStory(me.id, { media_type: isVideo ? "video" : "image", media_url: url, body: body.trim() || null, bg, establishment_id });
      }
      setBody("");
      pick(null);
      onPosted();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const valid = mode === "text" ? body.trim().length > 0 : !!file;

  return (
    <Sheet open={open} onClose={onClose} title="Nouvelle story">
      <p className="-mt-1 text-[13px] text-muted">Visible 24 h par toute la communauté.</p>
      <div className="mt-3 flex gap-2">
        {(
          [
            { key: "media", label: "Photo ou vidéo", icon: Film },
            { key: "text", label: "Texte", icon: Type },
          ] as const
        ).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            aria-pressed={mode === key}
            className={cx(
              "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-semibold",
              mode === key ? "bg-ink text-white" : "border border-sand",
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      {mode === "media" ? (
        <div className="mt-4">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
          />
          {preview ? (
            <div className="relative mx-auto aspect-[9/16] max-h-[46dvh] overflow-hidden rounded-3xl bg-ink shadow-card">
              {isVideo ? (
                <video src={preview} className="size-full object-cover" autoPlay muted loop playsInline />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Aperçu" className="size-full object-cover" />
              )}
              <button
                onClick={() => pick(null)}
                className="absolute right-2 top-2 grid size-10 place-items-center rounded-full bg-ink/80 text-white"
                aria-label="Retirer"
              >
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => input.current?.click()}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-sand text-muted hover:border-ink hover:text-ink"
            >
              <ImagePlus className="size-8" />
              <span className="font-semibold">Choisir une photo ou une vidéo</span>
              <span className="text-[12px]">Vidéo : {MAX_VIDEO_SECONDS} s maximum</span>
            </button>
          )}
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={80}
            placeholder="Ajouter une légende (facultatif)"
            className="mt-3 h-12 w-full rounded-2xl border border-sand bg-cream/50 px-4 outline-none focus:border-ink"
          />
        </div>
      ) : (
        <div className="mt-4">
          <div className={cx("grid aspect-[4/5] max-h-[40dvh] w-full place-items-center rounded-3xl px-6 shadow-card", BG[bg])}>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={160}
              rows={4}
              placeholder="Écrivez votre message…"
              aria-label="Texte de la story"
              className="w-full resize-none bg-transparent text-center font-display text-[26px] font-extrabold leading-tight outline-none placeholder:opacity-50"
            />
          </div>
          <div className="mt-3 flex items-center justify-center gap-3">
            {(["jaune", "noir", "blanc"] as const).map((c) => (
              <button
                key={c}
                onClick={() => setBg(c)}
                aria-label={`Fond ${c}`}
                aria-pressed={bg === c}
                className={cx("size-9 rounded-full ring-[1.5px] ring-ink transition active:scale-90", BG[c], bg === c && "outline-2 outline-offset-2 outline-ink")}
              />
            ))}
          </div>
        </div>
      )}

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Button className="mt-4 w-full" disabled={!valid || busy} onClick={submit}>
        {busy ? "Partage…" : "Partager ma story"}
      </Button>
    </Sheet>
  );
}
