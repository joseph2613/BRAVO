"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Flag, Heart, ImagePlus, MessageCircle, Newspaper, Quote, Send, Star, X } from "lucide-react";
import { AppFrame, Avatar, Button, Photo, Sheet, Spinner, Stars, cx } from "@/components/ui";
import {
  addComment,
  createPost,
  getEmployeeForProfile,
  getOwnedEstablishment,
  listComments,
  listEstablishments,
  listFeedbacks,
  listFollows,
  listPosts,
  report,
  setFollow,
  toggleLike,
  uploadPhoto,
  type FeedTab,
} from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Comment, Establishment, Feedback, Post, PostKind, Profile } from "@/lib/types";

const TABS: { key: FeedTab; label: string }[] = [
  { key: "pour-vous", label: "Pour vous" },
  { key: "equipe", label: "Mon équipe" },
  { key: "abonnements", label: "Mes abonnements" },
];

export default function Communaute() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<FeedTab>("pour-vous");
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [composer, setComposer] = useState(false);
  const [commentsFor, setCommentsFor] = useState<Post | null>(null);
  const [estabs, setEstabs] = useState<Establishment[]>([]);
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
    if (user) listFollows(user.id).then((f) => setFollowed(f.establishments));
  }, [user]);

  const tabs = TABS.filter((t) => t.key !== "equipe" || user?.role !== "membre");

  async function follow(id: string) {
    if (!user) return router.push("/inscription?role=membre");
    const on = !followed.includes(id);
    setFollowed((f) => (on ? [...f, id] : f.filter((x) => x !== id)));
    await setFollow(user.id, { establishment: id }, on);
  }

  return (
    <AppFrame>
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-[34px] font-semibold leading-tight">Communauté</h1>
          <p className="text-[14px] text-muted">Les coulisses de la salle, par ceux qui la font vivre.</p>
        </div>
      </div>

      {/* ---------- Onglets ---------- */}
      <div className="sticky top-14 z-20 -mx-4 mt-4 bg-cream/90 px-4 py-2 backdrop-blur-md">
        <div className="no-scrollbar flex gap-2 overflow-x-auto" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cx(
                "min-h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition",
                tab === t.key ? "bg-night text-white" : "border border-sand bg-paper text-ink/70",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ---------- Écrire ---------- */}
      {user ? (
        <button
          onClick={() => setComposer(true)}
          className="mt-3 flex w-full items-center gap-3 rounded-[26px] border border-sand/70 bg-paper p-3 text-left shadow-card"
        >
          <Avatar name={user.display_name} src={user.avatar_url} size={42} />
          <span className="flex-1 text-muted">Partager un moment de service…</span>
          <span className="grid size-10 place-items-center rounded-full bg-blush text-tomato">
            <ImagePlus className="size-5" />
          </span>
        </button>
      ) : (
        <div className="mt-3 flex items-center gap-3 rounded-[26px] bg-night p-4 text-white">
          <p className="flex-1 text-[14px] text-white/80">Rejoignez la communauté pour aimer, commenter et suivre.</p>
          <Link href="/inscription?role=membre" className="rounded-full bg-tomato px-4 py-2.5 text-sm font-semibold">
            Rejoindre
          </Link>
        </div>
      )}

      {/* ---------- Établissements à suivre ---------- */}
      {tab === "pour-vous" && estabs.length > 0 && (
        <section className="mt-5">
          <h2 className="text-[13px] font-semibold text-muted">Établissements à suivre</h2>
          <div className="no-scrollbar -mx-4 mt-2 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
            {estabs.map((e) => {
              const on = followed.includes(e.id);
              return (
                <div key={e.id} className="w-44 shrink-0 snap-start rounded-3xl border border-sand/70 bg-paper p-3 shadow-card">
                  <Avatar name={e.name} size={44} />
                  <p className="mt-2 truncate font-semibold">{e.name}</p>
                  <p className="truncate text-[12px] text-muted">
                    {e.kind} · {e.city}
                  </p>
                  {e.owner_id !== user?.id && (
                    <button
                      onClick={() => follow(e.id)}
                      className={cx(
                        "mt-3 min-h-9 w-full rounded-full text-[13px] font-semibold",
                        on ? "border border-sand text-ink/70" : "bg-night text-white",
                      )}
                    >
                      {on ? "Suivi" : "Suivre"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ---------- Fil ---------- */}
      <div className="mt-5 grid gap-4">
        {!posts ? (
          <Spinner />
        ) : posts.length === 0 ? (
          <EmptyFeed tab={tab} loggedIn={!!user} />
        ) : (
          posts.map((p, i) => (
            <PostCard key={p.id} post={p} me={user} index={i} onComments={() => setCommentsFor(p)} />
          ))
        )}
      </div>

      {user && (
        <Composer
          open={composer}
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

function EmptyFeed({ tab, loggedIn }: { tab: FeedTab; loggedIn: boolean }) {
  const text =
    !loggedIn && tab !== "pour-vous"
      ? "Connectez-vous pour voir ce fil."
      : tab === "equipe"
        ? "Rien de votre équipe pour l'instant. Lancez la première publication !"
        : tab === "abonnements"
          ? "Suivez des établissements ou des serveurs pour les retrouver ici."
          : "Aucune publication pour l'instant.";
  return <p className="rounded-3xl border border-dashed border-sand p-8 text-center text-muted">{text}</p>;
}

/* ------------------------------------------------------------------ */
function PostCard({ post, me, index, onComments }: { post: Post; me: Profile | null; index: number; onComments: () => void }) {
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [burst, setBurst] = useState(0);
  const [reported, setReported] = useState(false);
  const router = useRouter();

  async function like() {
    if (!me) return router.push("/inscription?role=membre");
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    if (next) setBurst((b) => b + 1);
    await toggleLike(me.id, post.id, next);
  }

  const kindLabel: Record<PostKind, string> = { photo: "Photo", actu: "Actu", avis: "Avis client" };

  return (
    <article
      className="animate-rise overflow-hidden rounded-[28px] border border-sand/70 bg-paper shadow-card"
      style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}
    >
      <header className="flex items-center gap-3 p-4 pb-3">
        <Avatar name={post.establishment && post.author.role === "restaurateur" ? post.establishment.name : post.author.display_name} src={post.author.avatar_url} size={42} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">
            {post.establishment && post.author.role === "restaurateur" ? post.establishment.name : post.author.display_name}
          </p>
          <p className="truncate text-[12.5px] text-muted">
            {post.author.role !== "restaurateur" && post.establishment ? `${post.establishment.name} · ` : ""}
            {post.establishment?.city && post.author.role === "restaurateur" ? `${post.establishment.city} · ` : ""}
            {timeAgo(post.created_at)}
          </p>
        </div>
        <span
          className={cx(
            "rounded-full px-2.5 py-1 text-[11px] font-semibold",
            post.kind === "avis" ? "bg-blush text-tomato" : post.kind === "photo" ? "bg-sage text-moss" : "bg-cream text-ink/70",
          )}
        >
          {kindLabel[post.kind]}
        </span>
      </header>

      {post.body && <p className="whitespace-pre-line px-4 pb-3 text-[15.5px] leading-relaxed">{post.body}</p>}

      {post.image_url && (
        <div className="relative px-2" onDoubleClick={() => !liked && like()}>
          <Photo src={post.image_url} className="aspect-[4/3] w-full rounded-[22px]" />
          {burst > 0 && (
            <Heart key={burst} className="pointer-events-none absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 fill-white text-white drop-shadow-lg [animation:likepop_.9s_ease-out_forwards]" />
          )}
        </div>
      )}

      {post.review && (
        <div className="mx-3 rounded-[22px] bg-blush/70 p-4">
          <div className="flex items-center justify-between">
            <Stars value={post.review.rating} />
            <span className="text-[12px] font-semibold text-tomato">pour {post.review.employee_name}</span>
          </div>
          <p className="mt-2 flex gap-2 font-display text-[18px] leading-snug">
            <Quote className="mt-1 size-4 shrink-0 text-tomato" />
            {post.review.message}
          </p>
          <p className="mt-2 text-[12px] text-ink/60">
            {post.review.client_name ?? "Un client"} · partagé avec son accord
          </p>
        </div>
      )}

      <footer className="flex items-center gap-1 px-2 py-2">
        <button
          onClick={like}
          aria-pressed={liked}
          className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium hover:bg-cream"
        >
          <Heart key={String(liked)} className={cx("size-[22px]", liked ? "animate-pop fill-tomato text-tomato" : "text-ink/70")} />
          {likes > 0 && <span className="tabular-nums">{likes}</span>}
        </button>
        <button onClick={onComments} className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-medium hover:bg-cream">
          <MessageCircle className="size-[22px] text-ink/70" />
          {post.comments > 0 && <span className="tabular-nums">{post.comments}</span>}
        </button>
        <button
          disabled={reported}
          onClick={async () => {
            await report({ postId: post.id }, "Publication signalée");
            setReported(true);
          }}
          className="ml-auto flex min-h-11 items-center gap-1 rounded-full px-3 text-[12px] text-muted hover:bg-cream disabled:text-moss"
          aria-label="Signaler"
        >
          <Flag className="size-4" /> {reported ? "Signalé" : ""}
        </button>
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------ */
function CommentsSheet({
  post,
  me,
  onClose,
  onAdded,
}: {
  post: Post | null;
  me: Profile | null;
  onClose: () => void;
  onAdded: (postId: string) => void;
}) {
  const [items, setItems] = useState<Comment[] | null>(null);
  const [text, setText] = useState("");
  useEffect(() => {
    if (!post) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- remise à zéro à l'ouverture
    setItems(null);
    listComments(post.id).then(setItems);
  }, [post]);

  return (
    <Sheet open={!!post} onClose={onClose} title="Commentaires">
      {!items ? (
        <Spinner />
      ) : (
        <ul className="grid gap-4">
          {items.length === 0 && <li className="text-center text-muted">Soyez le premier à commenter.</li>}
          {items.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar name={c.author.display_name} src={c.author.avatar_url} size={34} />
              <div className="min-w-0 flex-1 rounded-2xl bg-cream px-3.5 py-2.5">
                <p className="text-[13px] font-semibold">
                  {c.author.display_name} <span className="font-normal text-muted">· {timeAgo(c.created_at)}</span>
                </p>
                <p className="text-[15px]">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {me ? (
        <form
          className="sticky bottom-0 mt-5 flex items-center gap-2 bg-paper pt-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!text.trim() || !post) return;
            await addComment(me.id, post.id, text.trim());
            setText("");
            onAdded(post.id);
            setItems(await listComments(post.id));
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Ajouter un commentaire…"
            className="min-h-12 flex-1 rounded-full border border-sand bg-cream px-4 outline-none focus:border-ink"
          />
          <button className="grid size-12 place-items-center rounded-full bg-tomato text-white disabled:opacity-40" disabled={!text.trim()} aria-label="Envoyer">
            <Send className="size-5" />
          </button>
        </form>
      ) : (
        <Link href="/inscription?role=membre" className="mt-5 block text-center font-semibold underline">
          Rejoindre la communauté pour commenter
        </Link>
      )}
    </Sheet>
  );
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
              className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-sand text-muted hover:border-tomato hover:text-tomato"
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

      {error && <p className="mt-3 rounded-2xl bg-blush px-4 py-3 text-sm text-tomato-dark">{error}</p>}
      <Button className="mt-4 w-full" disabled={!valid || busy} onClick={submit}>
        {busy ? "Publication…" : "Publier"}
      </Button>
    </Sheet>
  );
}
