"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Check, MapPin, Share2, Store } from "lucide-react";
import { AppFrame, Avatar, Button, HapicyMark, Spinner, Stars, Tabs } from "@/components/ui";
import { ReviewCard } from "@/components/ReviewCard";
import { CommentsSheet, PostCard } from "@/components/Post";
import { getPlace, listFollows, setFollow } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Post } from "@/lib/types";

type Data = NonNullable<Awaited<ReturnType<typeof getPlace>>>;

export default function Lieu({ id }: { id: string }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const [data, setData] = useState<Data | null | undefined>(undefined);
  const [tab, setTab] = useState<"avis" | "posts">("avis");
  const [following, setFollowing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [commentsFor, setCommentsFor] = useState<Post | null>(null);

  useEffect(() => {
    if (loading) return;
    getPlace(id, user?.id ?? null).then(setData);
  }, [id, user?.id, loading]);

  useEffect(() => {
    if (!user) return;
    listFollows(user.id).then((f) => setFollowing(f.establishments.includes(id)));
  }, [user, id]);

  const avg = useMemo(() => {
    const r = data?.reviews ?? [];
    return r.length ? r.reduce((s, x) => s + x.rating, 0) / r.length : 0;
  }, [data]);

  if (data === undefined) return <AppFrame><Spinner /></AppFrame>;
  if (data === null) {
    return (
      <AppFrame title="Lieu">
        <div className="py-16 text-center">
          <Store className="mx-auto size-10 text-muted" />
          <h1 className="mt-3 font-display text-2xl font-extrabold">Lieu introuvable</h1>
          <Link href="/recherche" className="mt-5 inline-block">
            <Button>Chercher un lieu</Button>
          </Link>
        </div>
      </AppFrame>
    );
  }
  const { place, team, reviews, posts } = data;

  async function toggleFollow() {
    if (!user) return router.push("/inscription?role=membre");
    const next = !following;
    setFollowing(next);
    await setFollow(user.id, { establishment: place.id }, next);
  }

  async function share() {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title: place.name, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch {}
  }

  return (
    <AppFrame title={place.name}>
      {/* ---------- Enseigne façon néon rétro ---------- */}
      <section className="relative overflow-hidden rounded-[28px] bg-ink px-5 pb-5 pt-6 text-white shadow-[4px_4px_0_0_#ffd43b]">
        <div className="flex items-center gap-2 text-[12px] font-semibold uppercase text-white/60">
          <Store className="size-3.5" /> {place.kind ?? "Établissement"}
        </div>
        <h1 className="mt-2 text-balance font-display text-[36px] font-extrabold leading-[1.05] text-tomato">{place.name}</h1>
        {place.city && (
          <p className="mt-2 inline-flex items-center gap-1 text-[14px] text-white/80">
            <MapPin className="size-4" /> {place.city}
          </p>
        )}
        <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-dashed border-white/25 pt-4 text-center">
          <div>
            <dt className="text-[12px] text-white/60">équipe</dt>
            <dd className="font-display text-[22px] font-extrabold tabular-nums">{team.length}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-white/60">avis publics</dt>
            <dd className="font-display text-[22px] font-extrabold tabular-nums">{reviews.length}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-white/60">note</dt>
            <dd className="font-display text-[22px] font-extrabold tabular-nums">{avg ? avg.toFixed(1).replace(".", ",") : "–"}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant={following ? "ghost" : "primary"} className="min-h-11" onClick={toggleFollow}>
          {following ? (
            <>
              <Check className="size-4" /> Suivi
            </>
          ) : (
            "Suivre ce lieu"
          )}
        </Button>
        <Button variant="ghost" className="min-h-11" onClick={share}>
          <Share2 className="size-4" /> {copied ? "Lien copié" : "Partager"}
        </Button>
      </div>

      {/* ---------- L'équipe ---------- */}
      <section className="mt-6">
        <h2 className="font-display text-[19px] font-extrabold">L&apos;équipe</h2>
        <p className="text-[13px] text-muted">Touchez « Merci » pour remercier quelqu&apos;un, sans créer de compte.</p>
        {team.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-sand p-5 text-center text-muted">L&apos;équipe n&apos;est pas encore sur Hapicy.</p>
        ) : (
          <ul className="no-scrollbar -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2">
            {team.map((e, i) => (
              <li
                key={e.id}
                className={`w-[132px] shrink-0 rounded-2xl bg-paper p-3 text-center shadow-card ${i % 2 ? "rotate-1" : "-rotate-1"}`}
              >
                <Link href={`/profil/${e.id}`} className="block">
                  <span className="mx-auto block w-fit">
                    <Avatar name={`${e.first_name} ${e.last_name ?? ""}`} src={e.photo_url} size={64} />
                  </span>
                  <span className="mt-2 block truncate font-display text-[15px] font-bold">{e.first_name}</span>
                  <span className="block truncate text-[12px] text-muted">{e.job_title}</span>
                </Link>
                <Link
                  href={`/merci/${e.id}`}
                  className="mt-2.5 flex min-h-9 items-center justify-center gap-1 rounded-xl bg-ink font-display text-[13px] font-bold text-white"
                >
                  <HapicyMark plain className="size-4" /> Merci
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Tabs
        className="mt-5"
        items={[
          { key: "avis" as const, label: `Avis · ${reviews.length}` },
          { key: "posts" as const, label: `Publications · ${posts.length}` },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "avis" ? (
        <div className="mt-4 grid gap-3">
          {reviews.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-sand p-6 text-center text-muted">Pas encore d&apos;avis public.</p>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[13px] text-muted">
                <Stars value={avg} size={14} /> Seuls les avis positifs partagés avec l&apos;accord du client sont visibles.
              </div>
              {reviews.slice(0, 20).map((r) => (
                <ReviewCard key={r.id} r={r} />
              ))}
            </>
          )}
        </div>
      ) : (
        <div className="-mx-4 mt-3 grid gap-3 sm:mx-0">
          {posts.length === 0 ? (
            <p className="mx-4 rounded-3xl border border-dashed border-sand p-6 text-center text-muted">Pas encore de publication.</p>
          ) : (
            posts.map((p, i) => <PostCard key={p.id} post={p} me={user} index={i} onComments={() => setCommentsFor(p)} />)
          )}
        </div>
      )}

      <CommentsSheet post={commentsFor} me={user} onClose={() => setCommentsFor(null)} onAdded={() => {}} />
    </AppFrame>
  );
}
