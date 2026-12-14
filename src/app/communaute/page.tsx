"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, Flag, Heart, ImagePlus, Link2, MessageCircle, MoreHorizontal, Newspaper, Send, Star, X } from "lucide-react";
import { AppFrame, Avatar, Button, Photo, Sheet, Spinner, Stars, Tabs, cx } from "@/components/ui";
import {
  addComment,
  createPost,
  getEmployeeForProfile,
  getOwnedEstablishment,
  listComments,
  listEstablishments,
  listFeaturedEmployees,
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
import type { Comment, Employee, Establishment, Feedback, Post, PostKind, Profile } from "@/lib/types";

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
        setComposer(true);
        history.replaceState(null, "", location.pathname);
      }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [user]);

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
        {user && user.role !== "membre" && (
          <button onClick={() => setComposer(true)} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
            <span className="relative">
              <Avatar name={user.display_name} src={user.avatar_url} size={64} story seen />
              <span className="absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full bg-tomato text-white ring-[3px] ring-cream">
                <span className="text-lg leading-none">+</span>
              </span>
            </span>
            <span className="w-full truncate text-center text-[11.5px] font-medium">Publier</span>
          </button>
        )}
        {people.map((p, i) => (
          <Link key={p.id} href={`/profil/${p.id}`} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
            <Avatar name={`${p.first_name} ${p.last_name ?? ""}`} src={p.photo_url} size={64} story seen={i > 3} />
            <span className="w-full truncate text-center text-[11.5px] font-medium">{p.first_name}</span>
          </Link>
        ))}
      </section>

      {/* ---------- Onglets ---------- */}
      <div className="sticky top-14 z-20 bg-cream/90 px-4 backdrop-blur-xl">
        <Tabs items={tabs} value={tab} onChange={setTab} />
      </div>

      {!user && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-3xl bg-ink p-4 text-white">
          <p className="flex-1 text-[14px] leading-snug text-white/85">
            <b className="font-display text-white">Rejoignez Hapicy</b> pour aimer, commenter et suivre vos serveurs préférés.
          </p>
          <Link href="/inscription?role=membre" className="rounded-2xl bg-white px-4 py-2.5 font-display text-sm font-bold text-ink">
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
                <BadgeCheck className="size-4 shrink-0 fill-tomato text-white" />
              </p>
              <p className="w-full truncate text-[12px] text-muted">
                {e.kind} · {e.city}
              </p>
              <button
                onClick={() => onFollow(e.id)}
                className={cx(
                  "mt-3 min-h-9 w-full rounded-xl font-display text-[13px] font-bold transition",
                  on ? "bg-cream text-ink" : "bg-tomato text-white",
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
function PostCard({ post, me, index, onComments }: { post: Post; me: Profile | null; index: number; onComments: () => void }) {
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [burst, setBurst] = useState(0);
  const [menu, setMenu] = useState(false);
  const [reported, setReported] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  async function like(force?: boolean) {
    if (!me) return router.push("/inscription?role=membre");
    const next = force ?? !liked;
    if (next) setBurst((b) => b + 1);
    if (next === liked) return;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    await toggleLike(me.id, post.id, next);
  }

  const isPlace = !!post.establishment && post.author.role === "restaurateur";
  const name = isPlace ? post.establishment!.name : post.author.display_name;
  const sub = isPlace ? post.establishment!.city : post.establishment ? post.establishment.name : null;

  return (
    <article className="animate-rise bg-paper sm:overflow-hidden sm:rounded-3xl sm:shadow-card" style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}>
      <header className="flex items-center gap-3 px-4 py-3">
        <Avatar name={name} src={post.author.avatar_url} size={38} story={isPlace} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 truncate font-display text-[14.5px] font-bold">
            <span className="truncate">{name}</span>
            {isPlace && <BadgeCheck className="size-4 shrink-0 fill-tomato text-white" aria-label="Établissement" />}
            <span className="shrink-0 font-sans text-[13px] font-normal text-muted">· {timeAgo(post.created_at)}</span>
          </p>
          {sub && <p className="truncate text-[12.5px] text-muted">{sub}</p>}
        </div>
        <div className="relative">
          <button onClick={() => setMenu(!menu)} className="grid size-10 place-items-center rounded-full hover:bg-cream" aria-label="Options">
            <MoreHorizontal className="size-5" />
          </button>
          {menu && (
            <div className="absolute right-0 top-11 z-10 w-48 overflow-hidden rounded-2xl bg-paper shadow-float ring-1 ring-sand">
              <button
                disabled={reported}
                onClick={async () => {
                  await report({ postId: post.id }, "Publication signalée");
                  setReported(true);
                  setMenu(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-[14px] font-semibold text-tomato hover:bg-cream"
              >
                <Flag className="size-4" /> {reported ? "Signalé, merci" : "Signaler"}
              </button>
            </div>
          )}
        </div>
      </header>

      {post.image_url && (
        <div className="relative select-none" onDoubleClick={() => like(true)}>
          <Photo src={post.image_url} className="aspect-[4/5] w-full sm:aspect-[4/4]" />
          {burst > 0 && (
            <Heart key={burst} className="pointer-events-none absolute left-1/2 top-1/2 size-28 -translate-x-1/2 -translate-y-1/2 fill-white text-white drop-shadow-xl [animation:likepop_.9s_ease-out_forwards]" />
          )}
        </div>
      )}

      {post.review && (
        <div className="relative mx-3 overflow-hidden rounded-3xl bg-brand p-6 text-white" onDoubleClick={() => like(true)}>
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <span className="rounded-full bg-white/20 px-3 py-1 font-display text-[12px] font-bold backdrop-blur">Avis client</span>
            <Stars value={post.review.rating} size={15} />
          </div>
          <p className="relative mt-5 font-display text-[23px] font-extrabold leading-[1.2] tracking-tight">« {post.review.message} »</p>
          <p className="relative mt-5 text-[13px] font-medium text-white/85">
            {post.review.client_name ?? "Un client"} pour <b className="text-white">{post.review.employee_name}</b> · partagé avec son accord
          </p>
          {burst > 0 && (
            <Heart key={burst} className="pointer-events-none absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 fill-white text-white [animation:likepop_.9s_ease-out_forwards]" />
          )}
        </div>
      )}

      {!post.image_url && !post.review && post.body && (
        <p className="whitespace-pre-line px-4 pb-1 text-[17px] leading-relaxed">{post.body}</p>
      )}

      {/* actions */}
      <div className="flex items-center gap-1 px-2 pt-1.5">
        <button onClick={() => like()} aria-pressed={liked} aria-label="J'aime" className="grid size-11 place-items-center rounded-full">
          <Heart key={String(liked)} className={cx("size-[26px]", liked ? "animate-pop fill-tomato text-tomato" : "text-ink")} strokeWidth={2} />
        </button>
        <button onClick={onComments} aria-label="Commenter" className="grid size-11 place-items-center rounded-full">
          <MessageCircle className="size-[25px] -scale-x-100" strokeWidth={2} />
        </button>
        <button
          aria-label="Copier le lien"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(location.origin + "/communaute");
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {}
          }}
          className="grid size-11 place-items-center rounded-full"
        >
          {copied ? <Link2 className="size-6 text-moss" /> : <Send className="size-[23px]" strokeWidth={2} />}
        </button>
      </div>
      <div className="px-4 pb-4">
        {likes > 0 && <p className="font-display text-[14px] font-bold">{likes} j&apos;aime</p>}
        {(post.image_url || post.review) && post.body && (
          <p className="mt-1 text-[14.5px] leading-snug">
            <b className="font-display font-bold">{name}</b> {post.body}
          </p>
        )}
        {post.comments > 0 ? (
          <button onClick={onComments} className="mt-1 text-[14px] text-muted">
            {post.comments > 1 ? `Voir les ${post.comments} commentaires` : "Voir le commentaire"}
          </button>
        ) : (
          <button onClick={onComments} className="mt-1 text-[14px] text-muted">
            Ajouter un commentaire…
          </button>
        )}
      </div>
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
