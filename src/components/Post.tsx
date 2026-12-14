"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { colorFor } from "@/lib/colors";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Flag, Heart, Link2, MessageCircle, MoreHorizontal, Send } from "lucide-react";
import { Avatar, Photo, Sheet, Spinner, Stars, cx } from "@/components/ui";
import { addComment, listComments, report, toggleLike } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import type { Comment, Post, Profile } from "@/lib/types";

/* ------------------------------------------------------------------ */
export function PostCard({ post, me, index, onComments }: { post: Post; me: Profile | null; index: number; onComments: () => void }) {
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
      className="bg-paper sm:overflow-hidden sm:rounded-3xl sm:shadow-card"
    >
      <header className="flex items-center gap-3 px-4 py-3">
        <Avatar name={name} src={post.author.avatar_url} size={38} story={isPlace} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex items-center gap-1 truncate font-display text-[14.5px] font-bold">
            <span className="truncate">{name}</span>
            {isPlace && <BadgeCheck className="size-4 shrink-0 fill-tomato text-black" aria-label="Établissement" />}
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
          <AnimatePresence>
            {bigHeart && (
              <motion.span
                key={burst}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.1, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="pointer-events-none absolute inset-0 grid place-items-center"
              >
                <Heart className="size-28 fill-pink text-pink drop-shadow-xl" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      )}

      {post.review && (
        <div
          className="relative mx-3 overflow-hidden rounded-3xl p-6 text-black"
          style={{ background: colorFor(post.id) }}
          onDoubleClick={() => like(true)}
        >
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/25 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <span className="rounded-full bg-black/10 px-3 py-1 font-display text-[12px] font-bold">Avis client</span>
            <span className="rounded-full bg-black px-2.5 py-1.5">
              <Stars value={post.review.rating} size={14} />
            </span>
          </div>
          <p className="relative mt-5 font-display text-[23px] font-extrabold leading-[1.2] tracking-tight">« {post.review.message} »</p>
          <p className="relative mt-5 text-[13px] font-medium text-black/70">
            {post.review.client_name ?? "Un client"} pour <b>{post.review.employee_name}</b> · partagé avec son accord
          </p>
          <AnimatePresence>
            {bigHeart && (
              <motion.span
                key={burst}
                initial={{ scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.1, opacity: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="pointer-events-none absolute inset-0 grid place-items-center"
              >
                <Heart className="size-28 fill-pink text-pink drop-shadow-xl" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      )}

      {!post.image_url && !post.review && post.body && (
        <p className="whitespace-pre-line px-4 pb-1 text-[17px] leading-relaxed">{post.body}</p>
      )}

      {/* actions */}
      <div className="flex items-center gap-1 px-2 pt-1.5">
        <button onClick={() => like()} aria-pressed={liked} aria-label="J'aime" className="grid size-11 place-items-center rounded-full">
          <motion.span
            key={`${liked}-${burst}`}
            initial={liked ? { scale: 0.6 } : false}
            animate={{ scale: 1 }}
            whileTap={{ scale: 0.85 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="grid"
          >
            <Heart className={cx("size-[26px]", liked ? "fill-pink text-pink" : "text-ink")} strokeWidth={2} />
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

