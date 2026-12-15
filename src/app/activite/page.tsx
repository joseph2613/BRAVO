"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Heart, MessageCircle, Sparkles } from "lucide-react";
import { MerciIcon } from "@/components/Post";
import { AppFrame, Avatar, Button, Spinner, Stars } from "@/components/ui";
import { listActivity, type Activity } from "@/lib/api";
import { euros, timeAgo } from "@/lib/format";
import { useSession } from "@/lib/session";
import { canPublish } from "@/lib/types";

function group(at: string) {
  const days = (Date.now() - new Date(at).getTime()) / 86_400_000;
  const today = new Date().toDateString() === new Date(at).toDateString();
  if (today) return "Aujourd'hui";
  if (days < 7) return "Cette semaine";
  return "Plus ancien";
}

export default function ActivitePage() {
  const { user, loading } = useSession();
  const [items, setItems] = useState<Activity[] | null>(null);

  useEffect(() => {
    if (user) listActivity(user).then(setItems);
  }, [user]);

  const sections = useMemo(() => {
    const out: { title: string; items: Activity[] }[] = [];
    for (const a of items ?? []) {
      const t = group(a.at);
      const s = out.find((x) => x.title === t);
      if (s) s.items.push(a);
      else out.push({ title: t, items: [a] });
    }
    return out;
  }, [items]);

  if (loading) return <AppFrame title="Activité"><Spinner /></AppFrame>;

  if (!user) {
    return (
      <AppFrame title="Activité">
        <div className="px-6 py-16 text-center">
          <Heart className="mx-auto size-12 text-ink" />
          <h1 className="mt-4 text-balance font-display text-2xl font-extrabold">Vos mercis et vos commentaires, ici</h1>
          <p className="mt-2 text-pretty text-muted">Créez un compte gratuit pour suivre ce qui se passe autour de vous.</p>
          <Link href="/inscription?role=membre" className="mt-6 inline-block">
            <Button>Créer mon compte</Button>
          </Link>
        </div>
      </AppFrame>
    );
  }

  return (
    <AppFrame title="Activité">
      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <Sparkles className="mx-auto size-12 text-amber" />
          <h1 className="mt-4 text-balance font-display text-2xl font-extrabold">Rien de neuf pour l&apos;instant</h1>
          {canPublish(user.role) ? (
            <>
              <p className="mt-2 text-pretty text-muted">Publiez une photo ou une actu : les mercis et les commentaires arriveront ici.</p>
              <Link href="/communaute#publier" className="mt-6 inline-block">
                <Button>Publier</Button>
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-pretty text-muted">Les réponses à vos commentaires arriveront ici. Suivez vos serveurs et restaurants préférés.</p>
              <Link href="/communaute" className="mt-6 inline-block">
                <Button>Voir le fil</Button>
              </Link>
            </>
          )}
        </div>
      ) : (
        <div className="pb-6">
          {sections.map((s) => (
            <section key={s.title} className="mb-4">
              <h2 className="px-1 pb-2 pt-1 font-display text-[15px] font-extrabold">{s.title}</h2>
              <ul className="overflow-hidden rounded-3xl bg-paper shadow-card ring-1 ring-sand/70">
                {s.items.map((a, i) => (
                  <motion.li
                    key={a.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut", delay: Math.min(i, 8) * 0.03 }}
                    className="border-b border-sand/60 last:border-0"
                  >
                    <Row a={a} />
                  </motion.li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </AppFrame>
  );
}

function Row({ a }: { a: Activity }) {
  if (a.kind === "merci") {
    return (
      <Link href={`/profil/${a.employee.id}`} className="flex items-start gap-3 p-3.5 transition active:bg-sand/40">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tomato ring-[1.5px] ring-ink">
          <Heart className="size-5 fill-black text-black" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-pretty text-[14px] leading-snug">
            <b>{a.who}</b> a dit merci à <b>{a.employee.first_name}</b>
            {a.tip_cents > 0 && (
              <>
                {" "}avec un pourboire de <b className="tabular-nums">{euros(a.tip_cents)}</b>
              </>
            )}
            <span className="text-muted"> · {timeAgo(a.at)}</span>
          </p>
          <div className="mt-1"><Stars value={a.rating} size={13} /></div>
          {a.message && <p className="mt-1 line-clamp-2 text-pretty text-[13px] text-muted">« {a.message} »</p>}
        </div>
      </Link>
    );
  }
  return (
    <Link href={`/communaute#post-${a.post_id}`} className="flex items-center gap-3 p-3.5 transition active:bg-sand/40">
      <span className="relative shrink-0">
        <Avatar name={a.who} src={a.avatar} size={44} />
        <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-paper ring-2 ring-paper">
          {a.kind === "like" ? <MerciIcon on className="size-4" /> : <MessageCircle className="size-3.5 text-ink" />}
        </span>
      </span>
      <p className="min-w-0 flex-1 text-pretty text-[14px] leading-snug">
        <b>{a.who}</b> {a.kind === "like" ? "a dit merci pour votre publication" : <>a commenté : <span className="line-clamp-1 inline">{a.body}</span></>}
        <span className="text-muted"> · {timeAgo(a.at)}</span>
      </p>
    </Link>
  );
}
