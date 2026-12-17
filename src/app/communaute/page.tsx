"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, Film, ImagePlus, Newspaper, Search, Star, X } from "lucide-react";
import { AppFrame, Avatar, Button, Sheet, Spinner, Stars, Tabs, cx } from "@/components/ui";
import { CommentsSheet, PostCard } from "@/components/Post";
import { StoryRow } from "@/components/Stories";
import { MerciDuJour } from "@/components/MerciDuJour";
import {
  createPost,
  getEmployeeForProfile,
  getOwnedEstablishment,
  listEstablishments,
  listFeaturedEmployees,
  listFeedbacks,
  listFollows,
  listPosts,
  setFollow,
  uploadMedia,
  type FeedTab,
} from "@/lib/api";
import { useSession } from "@/lib/session";
import { MAX_VIDEO_MB, MAX_VIDEO_SECONDS, videoDuration } from "@/lib/media";
import { canPublish } from "@/lib/types";
import type { Employee, Establishment, Feedback, Post, PostKind, Profile } from "@/lib/types";

const TABS: { key: FeedTab; label: string }[] = [
  { key: "pour-vous", label: "Pour vous" },
  { key: "equipe", label: "Mon équipe" },
  { key: "abonnements", label: "Abonnements" },
];

export default function Communaute() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<FeedTab>("pour-vous");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [composer, setComposer] = useState(false);
  const [commentsFor, setCommentsFor] = useState<Post | null>(null);
  const [estabs, setEstabs] = useState<Establishment[]>([]);
  const [people, setPeople] = useState<(Employee & { establishment_name: string })[]>([]);
  const [followed, setFollowed] = useState<string[]>([]);

  const refresh = useCallback(() => {
    setPosts(null);
    listPosts(tab, user?.id ?? null).then(setPosts);
  }, [tab, user]);

  useEffect(() => {
    if (loading) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement du fil
    refresh();
  }, [refresh, loading]);

  useEffect(() => {
    listEstablishments().then(setEstabs);
    listFeaturedEmployees().then(setPeople);
    if (user) listFollows(user.id).then((f) => setFollowed(f.establishments));
  }, [user]);

  // Le bouton "+" de la barre du bas ouvre l'éditeur
  useEffect(() => {
    const open = () => {
      if (location.hash === "#publier" && user) {
        if (canPublish(user.role)) setComposer(true);
        history.replaceState(null, "", location.pathname);
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [user]);

  // Lien vers une publication précise (depuis Activité ou un profil)
  useEffect(() => {
    if (!posts || !location.hash.startsWith("#post-")) return;
    const el = document.getElementById(location.hash.slice(1));
    el?.scrollIntoView({ block: "start" });
  }, [posts]);

  const tabs = TABS.filter((t) => t.key !== "equipe" || user?.role !== "membre");

  async function follow(id: string) {
    if (!user) return router.push("/inscription?role=membre");
    const on = !followed.includes(id);
    setFollowed((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
    await setFollow(user.id, { establishment: id }, on);
  }

  return (
    <AppFrame flush>
      {/* ---------- Barre de recherche ---------- */}
      <Link
        href="/recherche"
        className="mx-4 mt-1 flex h-12 items-center gap-2.5 rounded-2xl bg-paper px-4 text-[15px] text-muted ring-[1.5px] ring-ink transition active:scale-[0.99]"
      >
        <Search className="size-[18px] text-ink" strokeWidth={2.4} />
        <span className="truncate">Rechercher un lieu, une personne…</span>
      </Link>

      {/* ---------- Stories ---------- */}
      <StoryRow me={user} people={people} />

      {/* ---------- Onglets ---------- */}
      <div className="sticky top-14 z-20 bg-cream/90 px-4 backdrop-blur-xl">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>

      {!user && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-3xl bg-paper p-4 text-ink ring-1 ring-sand">
          <p className="flex-1 text-pretty text-[14px] leading-snug text-ink/80">
            <b className="font-display text-ink">Rejoignez Hapicy</b> pour dire merci, commenter et suivre vos serveurs préférés.
          </p>
          <Link href="/inscription?role=membre" className="rounded-2xl bg-ink px-4 py-2.5 font-display text-sm font-bold text-white">
            Rejoindre
          </Link>
        </div>
      )}

      {/* ---------- Fil ---------- */}
      <div className="mt-2 grid min-w-0 grid-cols-1 gap-3 sm:gap-4">
        {tab === "pour-vous" && <MerciDuJour people={people} />}
        {!posts ? (
          <Spinner />
        ) : posts.length === 0 ? (
          <EmptyFeed tab={tab} loggedIn={!!user} />
        ) : (
          posts.map((p, i) => (
            <div key={p.id} className="contents">
              <PostCard post={p} me={user} index={i} onComments={() => setCommentsFor(p)} onDeleted={refresh} />
              {i === 1 && tab === "pour-vous" && estabs.length > 0 && (
                <Suggestions estabs={estabs} followed={followed} me={user} onFollow={follow} />
              )}
            </div>
          ))
        )}
      </div>

      {user && (
        <Composer
          open={composer && canPublish(user?.role)}
          onClose={() => setComposer(false)}
          me={user}
          onPosted={() => {
            setComposer(false);
            refresh();
          }}
        />
      )}
      <CommentsSheet
        post={commentsFor}
        me={user}
        onClose={() => setCommentsFor(null)}
        onAdded={(postId) => setPosts((ps) => ps?.map((p) => (p.id === postId ? { ...p, comments: p.comments + 1 } : p)) ?? null)}
      />
    </AppFrame>
  );
}

function Suggestions({
  estabs,
  followed,
  me,
  onFollow,
}: {
  estabs: Establishment[];
  followed: string[];
  me: Profile | null;
  onFollow: (id: string) => void;
}) {
  const list = estabs.filter((e) => e.owner_id !== me?.id);
  if (!list.length) return null;
  return (
    <section className="mx-3 rounded-3xl bg-paper py-4 shadow-card sm:mx-0">
      <div className="flex items-center justify-between px-4">
        <h2 className="font-display text-[15px] font-extrabold">Suggestions pour vous</h2>
      </div>
      <div className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto px-4">
        {list.map((e) => {
          const on = followed.includes(e.id);
          return (
            <div key={e.id} className="flex w-40 shrink-0 snap-start flex-col items-center rounded-2xl border border-sand p-4 text-center">
              <Link href={`/etablissement/${e.id}`} className="flex w-full flex-col items-center">
                <Avatar name={e.name} size={64} />
                <p className="mt-2 flex w-full items-center justify-center gap-1 truncate font-display text-[14px] font-bold">
                  <span className="truncate">{e.name}</span>
                  <BadgeCheck className="size-4 shrink-0 fill-tomato text-black" />
                </p>
                <p className="w-full truncate text-[12px] text-muted">
                  {e.kind} · {e.city}
                </p>
              </Link>
              <button
                onClick={() => onFollow(e.id)}
                className={cx(
                  "mt-3 min-h-9 w-full rounded-xl font-display text-[13px] font-bold transition",
                  on ? "bg-cream text-ink ring-1 ring-sand" : "bg-ink text-white",
                )}
              >
                {on ? "Suivi" : "Suivre"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function EmptyFeed({ tab, loggedIn }: { tab: FeedTab; loggedIn: boolean }) {
  const text =
    !loggedIn && tab !== "pour-vous"
      ? "Connectez-vous pour voir ce fil."
      : tab === "equipe"
        ? "Rien de votre équipe pour l'instant. Lancez la première publication !"
        : tab === "abonnements"
          ? "Suivez des établissements ou des serveurs pour les retrouver ici."
          : "Aucune publication pour l'instant.";
  return <p className="mx-4 mt-6 rounded-3xl bg-paper p-8 text-center text-muted">{text}</p>;
}

/* ------------------------------------------------------------------ */
function Composer({ open, onClose, me, onPosted }: { open: boolean; onClose: () => void; me: Profile; onPosted: () => void }) {
  const [kind, setKind] = useState<PostKind>("actu");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [estId, setEstId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Feedback[]>([]);
  const [review, setReview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    (async () => {
      if (me.role === "restaurateur") {
        const e = await getOwnedEstablishment(me.id);
        setEstId(e?.id ?? null);
        if (e) setReviews((await listFeedbacks({ establishmentId: e.id })).filter((f) => f.public_consent && !f.hidden && f.message));
      } else if (me.role === "professionnel") {
        const emp = await getEmployeeForProfile(me.id);
        setEstId(emp?.establishment_id ?? null);
        if (emp) setReviews((await listFeedbacks({ employeeId: emp.id })).filter((f) => f.public_consent && !f.hidden && f.message));
      }
    })();
  }, [open, me]);

  const kinds: { key: PostKind; label: string; icon: typeof Star }[] = [
    { key: "actu", label: "Actu", icon: Newspaper },
    { key: "photo", label: "Photo", icon: ImagePlus },
    { key: "video", label: "Vidéo", icon: Film },
    ...(me.role !== "membre" ? [{ key: "avis" as PostKind, label: "Avis client", icon: Star }] : []),
  ];

  async function pick(f: File | null) {
    setError(null);
    if (f && f.type.startsWith("video")) {
      if (f.size > MAX_VIDEO_MB * 1024 * 1024) return setError(`Vidéo trop lourde (${MAX_VIDEO_MB} Mo maximum).`);
      if ((await videoDuration(f)) > MAX_VIDEO_SECONDS + 0.5) return setError(`Vidéo trop longue : ${MAX_VIDEO_SECONDS} secondes maximum.`);
    }
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
    if (f) setKind(f.type.startsWith("video") ? "video" : "photo");
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const media = file && (kind === "photo" || kind === "video") ? await uploadMedia(me.id, file) : null;
      await createPost(me.id, {
        kind,
        body: body.trim(),
        image_url: kind === "photo" ? media : null,
        video_url: kind === "video" ? media : null,
        establishment_id: estId,
        feedback_id: kind === "avis" ? review : null,
      });
      setBody("");
      pick(null);
      setReview(null);
      onPosted();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const valid =
    kind === "avis"
      ? !!review
      : kind === "photo"
        ? !!file && !file.type.startsWith("video")
        : kind === "video"
          ? !!file?.type.startsWith("video")
          : body.trim().length > 0;

  return (
    <Sheet open={open} onClose={onClose} title="Nouvelle publication">
      <div className="flex gap-2">
        {kinds.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => {
              if (key !== kind && (key === "photo" || key === "video")) pick(null);
              setKind(key);
            }}
            aria-pressed={kind === key}
            className={cx(
              "flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full px-1 text-[13px] font-semibold",
              kind === key ? "bg-night text-white" : "border border-sand",
            )}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>

      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={4}
        maxLength={2000}
        placeholder={kind === "avis" ? "Un mot pour accompagner l'avis (facultatif)" : "Racontez un moment de service, une nouveauté…"}
        className="mt-4 w-full rounded-3xl border border-sand bg-cream/50 px-4 py-3 outline-none focus:border-ink"
      />

      {(kind === "photo" || kind === "video") && (
        <div className="mt-3">
          <input
            ref={input}
            type="file"
            accept={kind === "video" ? "video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp"}
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0] ?? null)}
          />
          {preview ? (
            <div className="relative overflow-hidden rounded-3xl bg-ink">
              {kind === "video" ? (
                <video src={preview} className="aspect-[4/5] max-h-[50dvh] w-full object-cover" autoPlay muted loop playsInline />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt="Aperçu" className="aspect-[4/3] w-full object-cover" />
              )}
              <button onClick={() => pick(null)} className="absolute right-2 top-2 grid size-10 place-items-center rounded-full bg-night/80 text-white" aria-label="Retirer">
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => input.current?.click()}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-sand text-muted hover:border-ink hover:text-ink"
            >
              {kind === "video" ? <Film className="size-8" /> : <ImagePlus className="size-8" />}
              <span className="font-semibold">{kind === "video" ? "Choisir une vidéo" : "Choisir une photo"}</span>
              {kind === "video" && <span className="text-[12px]">{MAX_VIDEO_SECONDS} s et {MAX_VIDEO_MB} Mo maximum</span>}
            </button>
          )}
        </div>
      )}

      {kind === "avis" && (
        <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto">
          <p className="text-[13px] text-muted">Seuls les avis positifs dont le client a donné son accord peuvent être partagés.</p>
          {reviews.length === 0 && <p className="rounded-2xl bg-cream p-4 text-center text-sm text-muted">Aucun avis partageable pour l&apos;instant.</p>}
          {reviews.map((r) => (
            <button
              key={r.id}
              onClick={() => setReview(r.id)}
              className={cx("rounded-2xl border p-3 text-left", review === r.id ? "border-tomato bg-blush/60" : "border-sand")}
            >
              <Stars value={r.rating} size={12} />
              <p className="mt-1 text-[14px]">« {r.message} »</p>
              <p className="text-[12px] text-muted">{r.client_name ?? "Client"}</p>
            </button>
          ))}
        </div>
      )}

      {error && <p className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <Button className="mt-4 w-full" disabled={!valid || busy} onClick={submit}>
        {busy ? "Publication…" : "Publier"}
      </Button>
    </Sheet>
  );
}
