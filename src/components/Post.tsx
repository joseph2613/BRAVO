"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { colorFor } from "@/lib/colors";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Flag, Link2, MessageCircle, MoreHorizontal, Send, Trash2 } from "lucide-react";
import { Avatar, HapicyMark, Sheet, Spinner, Stars } from "@/components/ui";
import { AutoVideo, MediaImage } from "@/components/Media";
import { addComment, deletePost, listComments, report, toggleLike } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { Comment, Post, Profile } from "@/lib/types";

/* ------------------------------------------------------------------ */
/** Le "merci" de Hapicy : un petit smiley à la place du cœur. */
export function MerciIcon({ on, className = "size-[27px]" }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="13" fill={on ? "#ffd43b" : "none"} stroke="#111" strokeWidth="2.4" />
      <rect x="10.6" y="9.5" width="3" height="6" rx="1.5" fill="#111" />
      <rect x="18.4" y="9.5" width="3" height="6" rx="1.5" fill="#111" />
      <path d="M9.5 19 Q16 26 22.5 19" fill="none" stroke="#111" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function BigMerci({ show, k }: { show: boolean; k: number }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          key={k}
          initial={{ scale: 0.4, opacity: 0, rotate: -12 }}
          animate={{ scale: 1, opacity: 1, rotate: 0 }}
          exit={{ scale: 1.1, opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
        >
          <HapicyMark plain className="size-28 drop-shadow-[4px_4px_0_rgba(17,17,17,0.9)]" />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function PostCard({
  post,
  me,
  index,
  onComments,
  onDeleted,
}: {
  post: Post;
  me: Profile | null;
  index: number;
  onComments: () => void;
  onDeleted?: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.likes);
  const [burst, setBurst] = useState(0);
  const [bigHeart, setBigHeart] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reported, setReported] = useState(false);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  async function like(force?: boolean) {
    if (!me) return router.push("/inscription?role=membre");
    const next = force ?? !liked;
    if (next) {
      setBurst((b) => b + 1);
      if (force) {
        setBigHeart(true);
        setTimeout(() => setBigHeart(false), 700);
      }
    }
    if (next === liked) return;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    await toggleLike(me.id, post.id, next);
  }

  const isPlace = !!post.establishment && post.author.role === "restaurateur";
  const name = isPlace ? post.establishment!.name : post.author.display_name;
  const sub = isPlace ? post.establishment!.city : post.establishment ? post.establishment.name : null;

  return (
    <motion.article
      id={`post-${post.id}`}
      style={{ scrollMarginTop: 112 }}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.25, ease: "easeOut", delay: Math.min(index, 3) * 0.04 }}
      className="mx-3 overflow-hidden rounded-3xl bg-paper shadow-card sm:mx-0"
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <Avatar name={name} src={post.author.avatar_url} size={38} story={isPlace} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 truncate font-display text-[14.5px] font-bold">
            {post.establishment ? (
              <Link href={`/etablissement/${post.establishment.id}`} className="truncate hover:underline">
                {name}
              </Link>
            ) : (
              <span className="truncate">{name}</span>
            )}
            {isPlace && <BadgeCheck className="size-4 shrink-0 fill-tomato text-black" aria-label="Établissement" />}
            <span className="shrink-0 font-sans text-[13px] font-normal text-muted">· {timeAgo(post.created_at)}</span>
          </p>
          {sub &&
            (post.establishment && !isPlace ? (
              <Link href={`/etablissement/${post.establishment.id}`} className="block truncate text-[12.5px] text-muted hover:underline">
                {sub}
              </Link>
            ) : (
              <p className="truncate text-[12.5px] text-muted">{sub}</p>
            ))}
        </div>
        <div className="relative">
          <button onClick={() => { setMenu(!menu); setConfirmDelete(false); }} className="grid size-10 place-items-center rounded-full hover:bg-cream" aria-label="Options">
            <MoreHorizontal className="size-5" />
          </button>
          {menu && (
            <div className="absolute right-0 top-11 z-10 w-56 overflow-hidden rounded-2xl bg-paper shadow-float">
              {me && me.id === post.author.id && (
                <button
                  onClick={async () => {
                    if (!confirmDelete) return setConfirmDelete(true);
                    await deletePost(me.id, post.id);
                    setMenu(false);
                    onDeleted?.();
                  }}
                  className="flex w-full items-center gap-2 border-b border-sand px-4 py-3 text-left text-[14px] font-semibold text-red-700 hover:bg-cream"
                >
                  <Trash2 className="size-4" /> {confirmDelete ? "Confirmer la suppression" : "Supprimer"}
                </button>
              )}
              <button
                disabled={reported}
                onClick={async () => {
                  await report({ postId: post.id }, "Publication signalée");
                  setReported(true);
                  setMenu(false);
                }}
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-[14px] font-semibold text-ink hover:bg-cream"
              >
                <Flag className="size-4" /> {reported ? "Signalé, merci" : "Signaler"}
              </button>
            </div>
          )}
        </div>
      </header>

      {post.video_url && (
        <div className="relative select-none" onDoubleClick={() => like(true)}>
          <AutoVideo src={post.video_url} className="aspect-[4/5] w-full" />
          <BigMerci show={bigHeart} k={burst} />
        </div>
      )}

      {post.image_url && (
        <div className="relative select-none" onDoubleClick={() => like(true)}>
          <MediaImage src={post.image_url} className="aspect-[4/5] w-full sm:aspect-[4/4]" />
          <BigMerci show={bigHeart} k={burst} />
        </div>
      )}

      {post.review && (
        <div
          className="relative mx-3 overflow-hidden rounded-3xl p-6 text-white shadow-[4px_4px_0_0_#ffd43b]"
          style={{ background: colorFor(post.id) }}
          onDoubleClick={() => like(true)}
        >
          <div className="relative flex items-center justify-between">
            <span className="rounded-full bg-tomato px-3 py-1 font-display text-[12px] font-bold text-black">Avis client</span>
            <span className="rounded-full bg-white/10 px-2.5 py-1.5">
              <Stars value={post.review.rating} size={14} />
            </span>
          </div>
          <p className="relative mt-5 font-display text-[23px] font-extrabold leading-[1.2] tracking-tight">« {post.review.message} »</p>
          <p className="relative mt-5 text-[13px] font-medium text-white/70">
            {post.review.client_name ?? "Un client"} pour <b>{post.review.employee_name}</b> · partagé avec son accord
          </p>
          <BigMerci show={bigHeart} k={burst} />
        </div>
      )}

      {!post.image_url && !post.video_url && !post.review && post.body && (
        // Les "actus" texte sont présentées comme un petit ticket de comptoir
        <div className="relative mx-3 select-none rounded-2xl bg-cream px-5 pb-5 pt-4 ring-[1.5px] ring-ink" onDoubleClick={() => like(true)}>
          <div className="flex items-center justify-between border-b-[1.5px] border-dashed border-ink/40 pb-2 font-mono text-[11px] uppercase text-muted">
            <span>Ticket n° {post.id.replace(/\W/g, "").slice(-4).toUpperCase().padStart(4, "0")}</span>
            <span className="tabular-nums">
              {new Date(post.created_at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
          </div>
          <p className="mt-3 whitespace-pre-line text-pretty font-display text-[19px] font-bold leading-snug">{post.body}</p>
          <BigMerci show={bigHeart} k={burst} />
        </div>
      )}

      {/* actions */}
      <div className="flex items-center gap-1 px-2 pt-1.5">
        <button onClick={() => like()} aria-pressed={liked} aria-label="Dire merci" className="grid size-11 place-items-center rounded-full">
          <motion.span
            key={`${liked}-${burst}`}
            initial={liked ? { scale: 0.6 } : false}
            animate={{ scale: 1 }}
            whileTap={{ scale: 0.85 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="grid"
          >
            <MerciIcon on={liked} />
          </motion.span>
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
        {likes > 0 && (
          <p className="font-display text-[14px] font-bold">
            <span className="tabular-nums">{likes}</span> merci{likes > 1 ? "s" : ""}
          </p>
        )}
        {(post.image_url || post.video_url || post.review) && post.body && (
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
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
export function CommentsSheet({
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
          <button className="grid size-12 place-items-center rounded-full bg-tomato text-black disabled:opacity-40" disabled={!text.trim()} aria-label="Envoyer">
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

