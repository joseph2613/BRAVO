"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, ImagePlus, Newspaper, Star, X } from "lucide-react";
import { AppFrame, Avatar, Button, Sheet, Spinner, Stars, Tabs, cx } from "@/components/ui";
import { CommentsSheet, PostCard } from "@/components/Post";
import { StoryViewer } from "@/components/Stories";
import { AnimatePresence } from "motion/react";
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
  uploadPhoto,
  type FeedTab,
} from "@/lib/api";
import { useSession } from "@/lib/session";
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
  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [seenStories, setSeenStories] = useState<string[]>([]);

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
      {/* ---------- Stories : les visages de la salle ---------- */}
      <section aria-label="À la une" className="no-scrollbar flex gap-3.5 overflow-x-auto px-4 pb-3 pt-1">
        {user && canPublish(user.role) && (
          <button onClick={() => setComposer(true)} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
            <span className="relative">
              <Avatar name={user.display_name} src={user.avatar_url} size={64} story seen />
              <span className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-tomato text-black ring-[3px] ring-cream">
                <span className="text-lg leading-none">+</span>
              </span>
            </span>
            <span className="w-full truncate text-center text-[11.5px] font-medium">Publier</span>
          </button>
        )}
        {people.map((p, i) => (
          <button
            key={p.id}
            onClick={() => {
              setStoryIndex(i);
              setSeenStories((s) => (s.includes(p.id) ? s : [...s, p.id]));
            }}
            aria-label={`Voir la story de ${p.first_name}`}
            className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 transition active:scale-95"
          >
            <Avatar name={`${p.first_name} ${p.last_name ?? ""}`} src={p.photo_url} size={64} story seen={seenStories.includes(p.id)} />
            <span className="w-full truncate text-center text-[11.5px] font-medium">{p.first_name}</span>
          </button>
        ))}
      </section>
      <AnimatePresence>
        {storyIndex !== null && <StoryViewer people={people} start={storyIndex} onClose={() => setStoryIndex(null)} />}
      </AnimatePresence>

      {/* ---------- Onglets ---------- */}
      <div className="sticky top-14 z-20 bg-cream/90 px-4 backdrop-blur-xl">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>

      {!user && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-3xl bg-paper p-4 text-ink ring-1 ring-sand">
          <p className="flex-1 text-[14px] leading-snug text-white/85">
            <b className="font-display">Rejoignez Hapicy</b> pour aimer, commenter et suivre vos serveurs préférés.
          </p>
          <Link href="/inscription?role=membre" className="rounded-2xl bg-tomato px-4 py-2.5 font-display text-sm font-bold text-white">
            Rejoindre
          </Link>
        </div>
      )}

      {/* ---------- Fil ---------- */}
      <div className="mt-2 grid gap-2 sm:gap-4">
        {!posts ? (
          <Spinner />
        ) : posts.length === 0 ? (
          <EmptyFeed tab={tab} loggedIn={!!user} />
        ) : (
          posts.map((p, i) => (
            <div key={p.id} className="contents">
              <PostCard post={p} me={user} index={i} onComments={() => setCommentsFor(p)} />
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
    <section className="bg-paper py-4 sm:rounded-3xl sm:shadow-card">
      <div className="flex items-center justify-between px-4">
        <h2 className="font-display text-[15px] font-extrabold">Suggestions pour vous</h2>
      </div>
      <div className="no-scrollbar mt-3 flex snap-x gap-3 overflow-x-auto px-4">
        {list.map((e) => {
          const on = followed.includes(e.id);
          return (
            <div key={e.id} className="flex w-40 shrink-0 snap-start flex-col items-center rounded-2xl border border-sand p-4 text-center">
              <Avatar name={e.name} size={64} />
              <p className="mt-2 flex w-full items-center justify-center gap-1 truncate font-display text-[14px] font-bold">
                <span className="truncate">{e.name}</span>
                <BadgeCheck className="size-4 shrink-0 fill-tomato text-black" />
              </p>
              <p className="w-full truncate text-[12px] text-muted">
                {e.kind} · {e.city}
              </p>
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
    ...(me.role !== "membre" ? [{ key: "avis" as PostKind, label: "Avis client", icon: Star }] : []),
  ];

  function pick(f: File | null) {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
    if (f) setKind("photo");
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const image_url = file ? await uploadPhoto(me.id, file) : null;
      await createPost(me.id, {
        kind,
        body: body.trim(),
        image_url,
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

  const valid = kind === "avis" ? !!review : kind === "photo" ? !!file : body.trim().length > 0;

  return (
    <Sheet open={open} onClose={onClose} title="Nouvelle publication">
      <div className="flex gap-2">
        {kinds.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setKind(key)}
            aria-pressed={kind === key}
            className={cx(
              "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-semibold",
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

      {kind === "photo" && (
        <div className="mt-3">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          {preview ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Aperçu" className="aspect-[4/3] w-full rounded-3xl object-cover" />
              <button onClick={() => pick(null)} className="absolute right-2 top-2 grid size-10 place-items-center rounded-full bg-night/80 text-white" aria-label="Retirer la photo">
                <X className="size-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => input.current?.click()}
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-sand text-muted hover:border-tomato hover:text-ink"
            >
              <ImagePlus className="size-8" />
              <span className="font-semibold">Choisir une photo</span>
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
