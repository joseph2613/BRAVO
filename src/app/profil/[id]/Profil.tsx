"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Briefcase, Film, Grid3x3, Lock, Plus, QrCode, Sparkles, TrendingUp } from "lucide-react";
import { AppFrame, Avatar, Button, Card, HapicyMark, Sheet, Spinner, Tabs, cx } from "@/components/ui";
import { MiniBars, QualityBars } from "@/components/Charts";
import { ReviewCard } from "@/components/ReviewCard";
import { QrBadge } from "@/components/QrBadge";
import { PinsShelf, computePins } from "@/components/Pins";
import { PayoutCard } from "@/components/PayoutCard";
import { MediaImage } from "@/components/Media";
import { Field } from "@/components/AuthCard";
import { addCareerStep, getEmployee, listFeedbacks, listFollows, listPostsByAuthor, listPublicReviews, setFollow } from "@/lib/api";
import { euros, fullName, monthName } from "@/lib/format";
import { useSession } from "@/lib/session";
import { useMediaUrl } from "@/lib/media";
import { colorFor } from "@/lib/colors";
import { computeStats, perDay } from "@/lib/stats";
import type { CareerStep, Employee, Establishment, Feedback, Post, PublicReview } from "@/lib/types";

type Loaded = { employee: Employee | null; establishment: Establishment | null; career: CareerStep[] };

export default function Profil({ id }: { id: string }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const [data, setData] = useState<Loaded | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[] | null>(null);
  const [publicReviews, setPublicReviews] = useState<PublicReview[]>([]);
  const [tab, setTab] = useState<"avis" | "posts" | "parcours">("avis");
  const [posts, setPosts] = useState<Post[]>([]);
  const [qrOpen, setQrOpen] = useState(false);
  const [stepOpen, setStepOpen] = useState(false);
  const [following, setFollowing] = useState(false);
  const [shown, setShown] = useState(8);

  useEffect(() => {
    getEmployee(id).then(setData);
    listPublicReviews(id).then(setPublicReviews);
  }, [id]);

  const emp = data?.employee;
  const est = data?.establishment;
  const isSelf = !!user && !!emp && emp.profile_id === user.id;
  const isBoss = !!user && !!est && est.owner_id === user.id;
  const privileged = isSelf || isBoss;

  useEffect(() => {
    if (!privileged) return;
    listFeedbacks({ employeeId: id }).then(setFeedbacks);
  }, [privileged, id]);

  useEffect(() => {
    if (emp?.profile_id) listPostsByAuthor(emp.profile_id, user?.id ?? null).then(setPosts);
  }, [emp?.profile_id, user?.id]);

  useEffect(() => {
    if (!user || !emp) return;
    listFollows(user.id).then((f) =>
      setFollowing(emp.profile_id ? f.profiles.includes(emp.profile_id) : f.establishments.includes(emp.establishment_id)),
    );
  }, [user, emp]);

  const stats = useMemo(() => computeStats(feedbacks ?? []), [feedbacks]);
  const days = useMemo(() => perDay(feedbacks ?? [], 14), [feedbacks]);
  const publicQualities = useMemo(
    () => computeStats(publicReviews.map((r) => ({ ...r, tip_cents: 0, tip_status: "none", public_consent: true, hidden: false }))).qualities,
    [publicReviews],
  );

  if (!data || loading) return <AppFrame><Spinner /></AppFrame>;
  if (!emp) {
    return (
      <AppFrame>
        <Card className="p-6 text-center">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Profil introuvable</h1>
          <Link href="/communaute" className="mt-4 inline-block font-semibold underline">Retour à la communauté</Link>
        </Card>
      </AppFrame>
    );
  }

  const name = fullName(emp);
  const since = emp.started_at ? new Date(emp.started_at).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) : null;

  async function toggleFollow() {
    if (!user) return router.push("/inscription?role=membre");
    const next = !following;
    setFollowing(next);
    await setFollow(user.id, emp!.profile_id ? { profile: emp!.profile_id } : { establishment: emp!.establishment_id }, next);
  }

  const statItems = privileged
    ? [
        { v: String(stats.count), l: "mercis" },
        { v: stats.count ? stats.avg.toFixed(1).replace(".", ",") : "–", l: "note" },
        { v: stats.count ? `${stats.recommend}%` : "–", l: "recommandent" },
      ]
    : [
        { v: String(publicReviews.length), l: "avis" },
        { v: String(data.career.length + 1), l: "établissements" },
        { v: String(new Date().getFullYear() - Math.min(...[emp.started_at ? +emp.started_at.slice(0, 4) : new Date().getFullYear(), ...data.career.map((c) => c.start_year ?? 9999)])), l: "ans de métier" },
      ];
  const highlights = (privileged ? stats.qualities : publicQualities).filter((q) => q.count > 0);

  return (
    <AppFrame title={emp.first_name.toLowerCase() + (emp.last_name ? "." + emp.last_name.toLowerCase() : "")}>
      {/* ---------- En-tête façon profil social ---------- */}
      <section className="animate-rise">
        <div className="flex items-center gap-5">
          <Avatar name={name} src={emp.photo_url} size={88} story />
          <div className="grid flex-1 grid-cols-3 text-center">
            {statItems.map((s) => (
              <div key={s.l}>
                <p className="font-display text-[20px] font-extrabold leading-tight tracking-tight">{s.v}</p>
                <p className="text-[12.5px] text-muted">{s.l}</p>
              </div>
            ))}
          </div>
        </div>
        <h1 className="mt-3 font-display text-[17px] font-extrabold">{name}</h1>
        <p className="text-[14.5px] leading-snug">
          {emp.job_title}
          {est && (
            <>
              {" "}chez{" "}
              <Link href={`/etablissement/${est.id}`} className="font-semibold underline decoration-tomato decoration-2 underline-offset-2">
                {est.name}
              </Link>
              {est.city ? ` · ${est.city}` : ""}
            </>
          )}
        </p>
        {since && <p className="text-[13.5px] text-muted">En poste depuis {since}</p>}

        <div className="mt-4 flex gap-2">
          {isSelf ? (
            <>
              <Button variant="ghost" className="min-h-10 flex-1 rounded-xl text-sm" onClick={() => setQrOpen(true)}>
                <QrCode className="size-4" /> Mon QR code
              </Button>
              <Link href="/communaute#publier" className="flex-1">
                <Button variant="ghost" className="min-h-10 w-full rounded-xl text-sm">
                  <Plus className="size-4" /> Publier
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Button variant={following ? "ghost" : "primary"} className="min-h-10 flex-1 rounded-xl text-sm" onClick={toggleFollow}>
                {following ? "Suivi·e" : "Suivre"}
              </Button>
              <Link href={`/merci/${emp.id}`} className="flex-1">
                <Button variant="ghost" className="min-h-10 w-full rounded-xl text-sm">
                  <HapicyMark plain className="size-4" /> Dire merci
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Points forts, façon "à la une" */}
        {highlights.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-5 flex gap-4 overflow-x-auto px-4">
            {highlights.map((q, i) => (
              <div key={q.key} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
                <span className={cx("grid size-[64px] place-items-center rounded-full p-[3px]", i === 0 ? "ring-story" : "bg-sand")}>
                  <span className="grid size-full place-items-center rounded-full border-2 border-paper bg-paper font-display text-[15px] font-extrabold">
                    {q.pct}%
                  </span>
                </span>
                <span className="w-full truncate text-center text-[11.5px] font-medium">{q.label}</span>
              </div>
            ))}
          </div>
        )}
        <PinsShelf pins={computePins(privileged ? feedbacks ?? [] : publicReviews, emp.started_at)} name={emp.first_name} />

        {isBoss && !isSelf && (
          <p className="mt-4 rounded-2xl bg-blush px-3.5 py-2.5 text-[12.5px] text-ink">
            Vue responsable : les notes sont un repère, jamais un critère seul de sanction ou de rémunération.
          </p>
        )}
      </section>

      {/* ---------- Pourboires (visibles par l'employé seulement) ---------- */}
      {isSelf && <PayoutCard />}

      {isSelf && (
        <section className="relative mt-6 overflow-hidden rounded-[28px] bg-night p-5 text-white shadow-float">
          <div className="relative flex items-center justify-between">
            <p className="font-display text-[13px] font-bold text-white/60">Pourboires · {monthName()}</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white/80">
              <Lock className="size-3" /> Vous seul
            </span>
          </div>
          <p className="relative mt-2 font-display text-[52px] font-extrabold leading-none tracking-tight">{euros(stats.tipsMonth)}</p>
          <p className="relative mt-2 flex items-center gap-1.5 text-[13px] text-white/70">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3fbf7f]/20 px-2 py-0.5 font-semibold text-[#7ee2ad]">
              <TrendingUp className="size-3.5" /> {stats.monthCount} mercis
            </span>
            {euros(stats.tipsTotal)} depuis le début
          </p>
          <div className="relative mt-5">
            <MiniBars data={days} value="tips" dark height={70} />
          </div>
        </section>
      )}

      {/* ---------- Qualités ---------- */}
      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 font-display text-[17px] font-extrabold">
          <Sparkles className="size-4 text-ink" />
          {isSelf ? "Ce que les clients aiment chez vous" : `Ce que les clients aiment chez ${emp.first_name}`}
        </h2>
        <div className="mt-4">
          <QualityBars items={privileged ? stats.qualities : publicQualities} />
        </div>
      </Card>

      {/* ---------- Onglets ---------- */}
      <Tabs
        className="mt-6"
        items={[
          { key: "avis" as const, label: privileged ? "Tous les avis" : "Avis" },
          { key: "posts" as const, label: `Publications${posts.length ? ` · ${posts.length}` : ""}` },
          { key: "parcours" as const, label: "Parcours" },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "avis" ? (
        <div className="mt-4 grid gap-3">
          {(privileged ? feedbacks ?? [] : publicReviews).slice(0, shown).map((r) => (
            <ReviewCard key={r.id} r={r} showPrivate={privileged} canHide={isBoss} />
          ))}
          {(privileged ? feedbacks ?? [] : publicReviews).length > shown && (
            <Button variant="ghost" onClick={() => setShown((n) => n + 10)}>
              Voir plus d&apos;avis
            </Button>
          )}
          {(privileged ? feedbacks ?? [] : publicReviews).length === 0 && (
            <p className="rounded-3xl border border-dashed border-sand p-6 text-center text-muted">Pas encore d&apos;avis.</p>
          )}
          {!privileged && (
            <p className="text-center text-[12px] text-muted">
              Seuls les avis positifs, avec l&apos;accord du client, sont affichés publiquement.
            </p>
          )}
        </div>
      ) : tab === "posts" ? (
        posts.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-dashed border-sand p-8 text-center">
            <Grid3x3 className="mx-auto size-8 text-muted" />
            <p className="mt-2 text-pretty text-muted">Pas encore de publication.</p>
            {isSelf && (
              <Link href="/communaute#publier" className="mt-4 inline-block">
                <Button>Publier une photo</Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="-mx-4 mt-3 grid grid-cols-3 gap-0.5 sm:mx-0 sm:overflow-hidden sm:rounded-2xl">
            {posts.map((p) => (
              <Link key={p.id} href={`/communaute#post-${p.id}`} className="relative aspect-square overflow-hidden bg-sand transition active:opacity-80">
                {p.video_url ? (
                  <>
                    <PreviewVideo src={p.video_url} />
                    <Film className="absolute right-1.5 top-1.5 size-4 text-white drop-shadow" aria-label="Vidéo" />
                  </>
                ) : p.image_url ? (
                  <MediaImage src={p.image_url} className="size-full" />
                ) : (
                  <div className="grid size-full place-items-center p-2.5 text-center" style={{ background: colorFor(p.id) }}>
                    <p className="line-clamp-4 text-pretty font-display text-[12px] font-bold leading-snug text-white">
                      {p.review?.message ?? p.body}
                    </p>
                  </div>
                )}
                {p.likes > 0 && (
                  <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[11px] font-bold text-white drop-shadow">
                    <span aria-hidden>☺</span> <span className="tabular-nums">{p.likes}</span>
                  </span>
                )}
              </Link>
            ))}
          </div>
        )
      ) : (
        <Card className="mt-4 p-5">
          <ol className="relative grid gap-5 border-l-2 border-sand pl-5">
            <TimelineItem
              current
              title={emp.job_title}
              place={est ? `${est.name}${est.city ? ` · ${est.city}` : ""}` : ""}
              years={`${emp.started_at?.slice(0, 4) ?? ""} – aujourd'hui`}
            />
            {[...data.career]
              .sort((a, b) => (b.start_year ?? 0) - (a.start_year ?? 0))
              .map((c) => (
                <TimelineItem key={c.id} title={c.job_title} place={c.place} years={`${c.start_year ?? ""} – ${c.end_year ?? ""}`} />
              ))}
          </ol>
          {isSelf && (
            <Button variant="soft" className="mt-5 w-full" onClick={() => setStepOpen(true)}>
              <Plus className="size-4" /> Ajouter une expérience
            </Button>
          )}
        </Card>
      )}

      {isSelf && (
        <Link
          href="/communaute"
          className="mt-6 flex items-center justify-between rounded-3xl border border-sand bg-paper p-4 font-semibold"
        >
          Voir la communauté <span className="text-ink">→</span>
        </Link>
      )}

      <Sheet open={qrOpen} onClose={() => setQrOpen(false)} title="Mon QR code">
        <QrBadge employee={emp} establishmentName={est?.name} />
      </Sheet>
      <AddStepSheet
        open={stepOpen}
        onClose={() => setStepOpen(false)}
        onAdd={async (s) => {
          const step = await addCareerStep({ ...s, employee_id: emp.id });
          setData({ ...data, career: [...data.career, step] });
          setStepOpen(false);
        }}
      />
    </AppFrame>
  );
}

function TimelineItem({ title, place, years, current }: { title: string; place: string; years: string; current?: boolean }) {
  return (
    <li className="relative">
      <span
        className={cx(
          "absolute -left-[29px] top-1 grid size-4 place-items-center rounded-full ring-4 ring-paper",
          current ? "bg-tomato" : "bg-sand",
        )}
      />
      <p className="flex items-center gap-1.5 font-semibold">
        <Briefcase className="size-3.5 text-muted" /> {title}
      </p>
      <p className="text-[14px] text-ink/75">{place}</p>
      <p className="text-[12px] text-muted">{years}</p>
    </li>
  );
}

function AddStepSheet({
  open,
  onClose,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  onAdd: (s: { place: string; job_title: string; start_year: number | null; end_year: number | null }) => Promise<void>;
}) {
  const [place, setPlace] = useState("");
  const [job, setJob] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  return (
    <Sheet open={open} onClose={onClose} title="Ajouter une expérience">
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd({ place, job_title: job, start_year: parseInt(start) || null, end_year: parseInt(end) || null });
        }}
      >
        <Field label="Établissement et ville" value={place} onChange={setPlace} placeholder="Le Comptoir · Lyon" />
        <Field label="Poste" value={job} onChange={setJob} placeholder="Serveuse" />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Début (année)" value={start} onChange={setStart} placeholder="2021" />
          <Field label="Fin (année)" value={end} onChange={setEnd} placeholder="2023" />
        </div>
        <Button>Ajouter</Button>
      </form>
    </Sheet>
  );
}

function PreviewVideo({ src }: { src: string }) {
  const url = useMediaUrl(src);
  if (!url) return <div className="size-full bg-ink" />;
  return <video src={`${url}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" />;
}
