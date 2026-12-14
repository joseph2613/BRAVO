"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, Coins, Heart, Megaphone, QrCode, Sparkles, Star, UserPlus } from "lucide-react";
import { AppFrame, Avatar, Button, Card, Sheet, Spinner } from "@/components/ui";
import { MiniBars, QualityBars } from "@/components/Charts";
import { ReviewCard } from "@/components/ReviewCard";
import { QrBadge } from "@/components/QrBadge";
import { Field } from "@/components/AuthCard";
import {
  addEmployee,
  createEstablishment,
  getInviteCode,
  getOwnedEstablishment,
  listFeedbacks,
  listTeam,
} from "@/lib/api";
import { euros, fullName, isThisMonth, monthName } from "@/lib/format";
import { useSession } from "@/lib/session";
import { computeStats, perDay } from "@/lib/stats";
import type { Employee, Establishment, Feedback } from "@/lib/types";

export default function Dashboard() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [est, setEst] = useState<Establishment | null | undefined>(undefined);
  const [team, setTeam] = useState<Employee[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [qrFor, setQrFor] = useState<Employee | null>(null);

  const load = useCallback(async (ownerId: string) => {
    const e = await getOwnedEstablishment(ownerId);
    setEst(e);
    if (!e) return;
    const [t, f] = await Promise.all([listTeam(e.id), listFeedbacks({ establishmentId: e.id })]);
    setTeam(t);
    setFeedbacks(f);
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace("/connexion");
    if (user.role !== "restaurateur") return router.replace(user.role === "professionnel" ? "/moi" : "/communaute");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- chargement des données
    load(user.id);
  }, [user, loading, router, load]);

  const month = useMemo(() => feedbacks.filter((f) => isThisMonth(f.created_at)), [feedbacks]);
  const stats = useMemo(() => computeStats(feedbacks), [feedbacks]);
  const monthStats = useMemo(() => computeStats(month), [month]);
  const days = useMemo(() => perDay(feedbacks, 14), [feedbacks]);

  if (loading || est === undefined) return <AppFrame wide><Spinner /></AppFrame>;
  if (!est) return <AppFrame><CreateEstablishment onDone={() => load(user!.id)} /></AppFrame>;

  const top = monthStats.qualities[0] ?? stats.qualities[0];

  return (
    <AppFrame wide>
      {/* ---------- En-tête ---------- */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {est.kind ?? "Établissement"} · {est.city}
          </p>
          <h1 className="font-display text-[34px] font-semibold leading-tight">{est.name}</h1>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <UserPlus className="size-4" /> Ajouter un salarié
        </Button>
      </div>

      {/* ---------- Chiffres du mois ---------- */}
      <section className="mt-5 grid gap-3 md:grid-cols-3">
        <div className="relative overflow-hidden rounded-[28px] bg-night p-5 text-white shadow-float">
          <div className="absolute -right-12 -top-12 size-40 rounded-full bg-tomato/45 blur-3xl" />
          <p className="relative flex items-center gap-1.5 text-[13px] text-white/65">
            <Coins className="size-4 text-coral" /> Pourboires distribués · {monthName()}
          </p>
          <p className="relative mt-2 font-display text-[44px] font-semibold leading-none">{euros(monthStats.tipsMonth)}</p>
          <p className="relative mt-2 text-[13px] text-white/60">
            à {new Set(month.filter((f) => f.tip_cents > 0).map((f) => f.employee_id)).size} membres de l&apos;équipe
          </p>
        </div>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-[13px] text-muted">
            <Heart className="size-4 text-tomato" /> Interactions clients · {monthName()}
          </p>
          <p className="mt-2 font-display text-[44px] font-semibold leading-none">{month.length}</p>
          <div className="mt-3">
            <MiniBars data={days} value="count" height={44} />
          </div>
        </Card>
        <Card className="p-5">
          <p className="flex items-center gap-1.5 text-[13px] text-muted">
            <Star className="size-4 text-tomato" /> Note moyenne
          </p>
          <p className="mt-2 font-display text-[44px] font-semibold leading-none">
            {stats.count ? stats.avg.toFixed(1).replace(".", ",") : "–"}
            <span className="text-xl text-muted"> / 5</span>
          </p>
          <p className="mt-3 text-[13px] text-muted">
            <b className="text-ink">{stats.recommend} %</b> des clients recommandent votre service
          </p>
        </Card>
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        {/* ---------- Équipe ---------- */}
        <Card className="p-2 sm:p-3">
          <div className="flex items-center justify-between px-3 pb-2 pt-3">
            <h2 className="font-display text-xl font-semibold">Votre équipe</h2>
            <span className="text-[13px] text-muted">{team.length} personnes</span>
          </div>
          <div className="hidden grid-cols-[1fr_72px_64px_84px_44px] gap-2 px-3 pb-2 text-[12px] font-medium text-muted sm:grid">
            <span>Nom</span>
            <span className="text-right">Bravos ({monthName().slice(0, 4)}.)</span>
            <span className="text-right">Note</span>
            <span className="text-right">Pourboires</span>
            <span />
          </div>
          <ul className="grid">
            {team.map((e) => {
              const fs = feedbacks.filter((f) => f.employee_id === e.id);
              const s = computeStats(fs);
              return (
                <li key={e.id} className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-2xl px-3 py-2.5 hover:bg-cream sm:grid-cols-[1fr_72px_64px_84px_44px]">
                  <Link href={`/profil/${e.id}`} className="flex min-w-0 items-center gap-3">
                    <Avatar name={fullName(e)} src={e.photo_url} size={42} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{fullName(e)}</span>
                      <span className="block truncate text-[13px] text-muted">
                        {e.job_title}
                        <span className="sm:hidden">
                          {" "}· {s.monthCount} bravos · {euros(s.tipsMonth)}
                        </span>
                      </span>
                    </span>
                  </Link>
                  <span className="hidden text-right font-semibold tabular-nums sm:block">{s.monthCount}</span>
                  <span className="hidden text-right tabular-nums sm:block">{s.count ? s.avg.toFixed(1).replace(".", ",") : "–"}</span>
                  <span className="hidden text-right font-semibold tabular-nums sm:block">{euros(s.tipsMonth)}</span>
                  <button
                    onClick={() => setQrFor(e)}
                    className="grid size-11 place-items-center justify-self-end rounded-full bg-cream text-ink hover:bg-blush hover:text-tomato"
                    aria-label={`QR code de ${e.first_name}`}
                  >
                    <QrCode className="size-5" />
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            onClick={() => setAddOpen(true)}
            className="m-2 flex min-h-12 w-[calc(100%-16px)] items-center justify-center gap-2 rounded-2xl border border-dashed border-sand text-sm font-semibold text-muted hover:border-tomato hover:text-tomato"
          >
            <UserPlus className="size-4" /> Ajouter un salarié et créer son QR code
          </button>
          <p className="px-3 pb-3 text-[12px] text-muted">
            Ces chiffres sont privés. Ils ne doivent jamais servir seuls à sanctionner ou rémunérer un salarié.
          </p>
        </Card>

        {/* ---------- Pourquoi les clients vous apprécient ---------- */}
        <div className="grid content-start gap-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
              <Sparkles className="size-5 text-tomato" /> Pourquoi vos clients vous apprécient
            </h2>
            {top && top.count > 0 && (
              <p className="mt-2 text-[15px] text-ink/80">
                <b className="text-tomato">{top.label}</b> revient dans {top.pct} % des retours ce mois-ci.
              </p>
            )}
            <div className="mt-4">
              <QualityBars items={(month.length ? monthStats : stats).qualities} />
            </div>
          </Card>
          <Link href="/communaute" className="flex items-center gap-3 rounded-[28px] bg-blush p-5">
            <span className="grid size-11 place-items-center rounded-2xl bg-tomato text-white">
              <Megaphone className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Publier dans la communauté</span>
              <span className="block text-[13px] text-ink/70">Une photo, une actu, ou un avis client partagé avec son accord.</span>
            </span>
            <ChevronRight className="size-5 text-tomato" />
          </Link>
        </div>
      </div>

      {/* ---------- Avis récents ---------- */}
      <section className="mt-6">
        <h2 className="font-display text-xl font-semibold">Avis récents</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {feedbacks.slice(0, 6).map((f) => (
            <ReviewCard
              key={f.id}
              r={f}
              showPrivate
              canHide
              employeeName={team.find((e) => e.id === f.employee_id)?.first_name}
            />
          ))}
        </div>
      </section>

      <AddEmployeeSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        est={est}
        onAdded={(e) => setTeam((t) => [...t, e])}
      />
      <Sheet open={!!qrFor} onClose={() => setQrFor(null)} title={qrFor ? `QR code de ${qrFor.first_name}` : ""}>
        {qrFor && <QrWithInvite employee={qrFor} est={est} />}
      </Sheet>
    </AppFrame>
  );
}

function QrWithInvite({ employee, est }: { employee: Employee; est: Establishment }) {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    if (!employee.profile_id) getInviteCode(employee.id).then(setCode);
  }, [employee]);
  return (
    <div className="grid gap-4">
      <QrBadge employee={employee} establishmentName={est.name} />
      {!employee.profile_id && code && (
        <div className="rounded-2xl bg-cream p-4 text-center">
          <p className="text-[13px] text-muted">Code à donner à {employee.first_name} pour relier son compte</p>
          <p className="mt-1 font-display text-3xl font-semibold tracking-[0.2em]">{code}</p>
        </div>
      )}
    </div>
  );
}

function AddEmployeeSheet({
  open,
  onClose,
  est,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  est: Establishment;
  onAdded: (e: Employee) => void;
}) {
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [job, setJob] = useState("Serveur·se");
  const [created, setCreated] = useState<Employee | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    onClose();
    setCreated(null);
    setFirst("");
    setLast("");
  }

  return (
    <Sheet open={open} onClose={close} title={created ? `${created.first_name} a son QR code` : "Ajouter un salarié"}>
      {created ? (
        <div className="grid gap-4">
          <QrWithInvite employee={created} est={est} />
          <p className="text-center text-[13px] text-muted">
            Imprimez ce QR code sur son t-shirt ou son badge : les clients le scannent pour dire bravo.
          </p>
          <Button variant="ghost" onClick={() => setCreated(null)}>
            Ajouter une autre personne
          </Button>
        </div>
      ) : (
        <form
          className="grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              const emp = await addEmployee(est.id, { first_name: first.trim(), last_name: last.trim(), job_title: job.trim() });
              onAdded(emp);
              setCreated(emp);
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prénom" value={first} onChange={setFirst} autoComplete="off" />
            <Field label="Nom" value={last} onChange={setLast} autoComplete="off" required={false} />
          </div>
          <label className="grid gap-1.5">
            <span className="text-[13px] font-semibold text-ink/80">Fonction</span>
            <select
              value={job}
              onChange={(e) => setJob(e.target.value)}
              className="w-full rounded-2xl border border-sand bg-paper px-4 py-3 outline-none focus:border-ink"
            >
              {["Serveur·se", "Chef·fe de rang", "Barman / Barmaid", "Sommelier·ère", "Maître d'hôtel", "Commis de salle", "Runner"].map((j) => (
                <option key={j}>{j}</option>
              ))}
            </select>
          </label>
          {error && <p className="rounded-2xl bg-blush px-4 py-3 text-sm text-tomato-dark">{error}</p>}
          <Button disabled={busy || !first.trim()}>{busy ? "Création…" : "Créer son QR code"}</Button>
        </form>
      )}
    </Sheet>
  );
}

function CreateEstablishment({ onDone }: { onDone: () => void }) {
  const { user } = useSession();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Card className="p-6">
      <h1 className="font-display text-2xl font-semibold">Votre établissement</h1>
      <p className="mt-1 text-muted">Dernière étape avant de créer les QR codes de votre équipe.</p>
      <form
        className="mt-5 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await createEstablishment(user!.id, name.trim(), city.trim());
            onDone();
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <Field label="Nom de l'établissement" value={name} onChange={setName} placeholder="Maison Lumière" />
        <Field label="Ville" value={city} onChange={setCity} placeholder="Toulouse" />
        {error && <p className="rounded-2xl bg-blush px-4 py-3 text-sm text-tomato-dark">{error}</p>}
        <Button>Créer</Button>
      </form>
    </Card>
  );
}
