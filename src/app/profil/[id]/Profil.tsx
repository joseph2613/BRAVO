"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Briefcase, Heart, Lock, Plus, QrCode, Sparkles, TrendingUp } from "lucide-react";
import { AppFrame, Avatar, Button, Card, Sheet, Spinner, cx } from "@/components/ui";
import { MiniBars, QualityBars } from "@/components/Charts";
import { ReviewCard } from "@/components/ReviewCard";
import { QrBadge } from "@/components/QrBadge";
import { Field } from "@/components/AuthCard";
import { addCareerStep, getEmployee, listFeedbacks, listFollows, listPublicReviews, setFollow } from "@/lib/api";
import { euros, fullName, monthName } from "@/lib/format";
import { useSession } from "@/lib/session";
import { computeStats, perDay } from "@/lib/stats";
import type { CareerStep, Employee, Establishment, Feedback, PublicReview } from "@/lib/types";

type Loaded = { employee: Employee | null; establishment: Establishment | null; career: CareerStep[] };

export default function Profil({ id }: { id: string }) {
  const { user, loading } = useSession();
  const router = useRouter();
  const [data, setData] = useState<Loaded | null>(null);
  const [feedbacks, setFeedbacks] = useState<Feedback[] | null>(null);
  const [publicReviews, setPublicReviews] = useState<PublicReview[]>([]);
  const [tab, setTab] = useState<"avis" | "parcours">("avis");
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
          <h1 className="font-display text-2xl font-semibold">Profil introuvable</h1>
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

  return (
    <AppFrame>
      {/* ---------- En-tête du profil ---------- */}
      <section className="relative overflow-hidden rounded-[32px] bg-paper shadow-card">
        <div className="relative h-28 overflow-hidden bg-night">
          <div className="absolute -left-10 -top-16 size-56 rounded-full bg-tomato/60 blur-3xl" />
          <div className="absolute right-0 top-0 size-40 rounded-full bg-coral/30 blur-3xl" />
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-12 flex items-end justify-between">
            <Avatar name={name} src={emp.photo_url} size={96} ring />
            <div className="flex gap-2">
              {isSelf ? (
                <Button variant="ghost" className="min-h-10 px-4 text-sm" onClick={() => setQrOpen(true)}>
                  <QrCode className="size-4" /> Mon QR code
                </Button>
              ) : (
                <>
                  <Button variant={following ? "ghost" : "dark"} className="min-h-10 px-4 text-sm" onClick={toggleFollow}>
                    {following ? "Suivi·e" : "Suivre"}
                  </Button>
                  <Link href={`/merci/${emp.id}`}>
                    <Button className="min-h-10 px-4 text-sm">
                      <Heart className="size-4" /> Dire bravo
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
          <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight">{name}</h1>
          <p className="text-[15px] text-ink/75">
            {emp.job_title}
            {est && (
              <>
                {" "}chez <b className="font-semibold text-ink">{est.name}</b>
                {est.city ? `, ${est.city}` : ""}
              </>
            )}
          </p>
          {since && <p className="mt-0.5 text-[13px] text-muted">En poste depuis {since}</p>}

          {/* Chiffres clés */}
          <div className="mt-5 grid grid-cols-3 divide-x divide-sand rounded-2xl bg-cream py-3 text-center">
            {privileged ? (
              <>
                <Stat value={stats.count ? stats.avg.toFixed(1).replace(".", ",") : "–"} label="Note moyenne" />
                <Stat value={String(stats.count)} label="Expériences" />
                <Stat value={stats.count ? `${stats.recommend} %` : "–"} label="Recommandent" />
              </>
            ) : (
              <>
                <Stat value={String(publicReviews.length)} label="Avis publics" />
                <Stat value={String(data.career.length + 1)} label="Établissements" />
                <Stat value={publicQualities[0]?.count ? publicQualities[0].label : "–"} label="Point fort" small />
              </>
            )}
          </div>
          {isBoss && !isSelf && (
            <p className="mt-3 rounded-2xl bg-blush/70 px-3 py-2 text-[12.5px] text-tomato-dark">
              Vue patron : les notes sont un repère, jamais un critère seul de sanction ou de rémunération.
            </p>
          )}
        </div>
      </section>

      {/* ---------- Pourboires (visibles par l'employé seulement) ---------- */}
      {isSelf && (
        <section className="relative mt-4 overflow-hidden rounded-[32px] bg-night p-5 text-white shadow-float">
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-tomato/40 blur-3xl" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[13px] text-white/60">Mes pourboires · {monthName()}</p>
              <p className="mt-1 font-display text-[44px] font-semibold leading-none">{euros(stats.tipsMonth)}</p>
              <p className="mt-2 flex items-center gap-1 text-[13px] text-white/70">
                <TrendingUp className="size-4 text-coral" /> {stats.monthCount} bravos ce mois · {euros(stats.tipsTotal)} au total
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/80">
              <Lock className="size-3" /> Visible par vous seul
            </span>
          </div>
          <div className="relative mt-5">
            <MiniBars data={days} value="tips" dark />
          </div>
        </section>
      )}

      {/* ---------- Qualités ---------- */}
      <Card className="mt-4 p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Sparkles className="size-4 text-tomato" />
          {isSelf ? "Ce que les clients aiment chez vous" : `Ce que les clients aiment chez ${emp.first_name}`}
        </h2>
        <div className="mt-4">
          <QualityBars items={privileged ? stats.qualities : publicQualities} />
        </div>
      </Card>

      {/* ---------- Onglets ---------- */}
      <div className="mt-6 flex gap-1 rounded-full bg-sand/60 p-1" role="tablist">
        {(["avis", "parcours"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cx(
              "min-h-10 flex-1 rounded-full text-sm font-semibold transition",
              tab === t ? "bg-paper shadow-card" : "text-ink/60",
            )}
          >
            {t === "avis" ? (privileged ? "Historique des avis" : "Avis") : "Parcours"}
          </button>
        ))}
      </div>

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
          Voir la communauté <span className="text-tomato">→</span>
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

function Stat({ value, label, small }: { value: string; label: string; small?: boolean }) {
  return (
    <div className="px-1">
      <p className={cx("font-display font-semibold leading-tight", small ? "truncate text-[17px] leading-[30px]" : "text-[26px]")}>{value}</p>
      <p className="text-[12px] text-muted">{label}</p>
    </div>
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
