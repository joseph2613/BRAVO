"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Coins, Heart, Megaphone, QrCode, Sparkles, Star, UserPlus } from "lucide-react";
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
  const hour = new Date().getHours();
  const hello = hour < 18 ? "Bonjour" : "Bonsoir";
  const actions = [
    { label: "Ajouter", icon: UserPlus, color: "#4cc2ff", onClick: () => setAddOpen(true) },
    { label: "QR codes", icon: QrCode, color: "#2fd6a0", onClick: () => team[0] && setQrFor(team[0]) },
    { label: "Publier", icon: Megaphone, color: "#ff5c9a", href: "/communaute#publier" },
    { label: "Avis", icon: Star, color: "#ffd43b", href: "#avis" },
  ];

  return (
    <AppFrame wide>
      {/* ---------- En-tête ---------- */}
      <div className="flex items-center gap-3">
        <Avatar name={est.name} size={48} story />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-muted">
            {hello} · {est.city}
          </p>
          <h1 className="truncate font-display text-[24px] font-extrabold leading-tight tracking-tight">{est.name}</h1>
        </div>
        <div className="hidden md:block">
          <Button className="min-h-11 rounded-xl" onClick={() => setAddOpen(true)}>
            <UserPlus className="size-4" /> Ajouter un salarié
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          {/* ---------- Carte principale façon appli bancaire ---------- */}
          <section className="relative overflow-hidden rounded-[30px] bg-night p-5 text-white shadow-float sm:p-6">
            <div className="absolute -right-16 -top-20 size-64 rounded-full bg-violet/30 blur-[70px]" />
            <div className="absolute -bottom-24 -left-10 size-56 rounded-full bg-pink/25 blur-[70px]" />
            <p className="relative font-display text-[13px] font-bold text-white/60">Pourboires distribués · {monthName()}</p>
            <p className="relative mt-1.5 font-display text-[56px] font-extrabold leading-none tracking-tight">{euros(monthStats.tipsMonth)}</p>
            <p className="relative mt-2.5 flex flex-wrap items-center gap-2 text-[13px] text-white/70">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#3fbf7f]/20 px-2 py-0.5 font-semibold text-[#7ee2ad]">
                <Coins className="size-3.5" /> {month.filter((f) => f.tip_cents > 0).length} pourboires
              </span>
              à {new Set(month.filter((f) => f.tip_cents > 0).map((f) => f.employee_id)).size} membres de l&apos;équipe
            </p>
            <div className="relative mt-5">
              <MiniBars data={days} value="tips" dark height={76} />
            </div>
            <div className="relative mt-5 grid grid-cols-4 gap-2 border-t border-white/10 pt-4">
              {actions.map(({ label, icon: Icon, color, onClick, href }) => {
                const inner = (
                  <>
                    <span className="grid size-12 place-items-center rounded-full text-black transition active:scale-95" style={{ background: color }}>
                      <Icon className="size-5" />
                    </span>
                    <span className="text-[12px] font-semibold text-white/85">{label}</span>
                  </>
                );
                return href ? (
                  <Link key={label} href={href} className="group flex flex-col items-center gap-1.5">
                    {inner}
                  </Link>
                ) : (
                  <button key={label} onClick={onClick} className="group flex flex-col items-center gap-1.5">
                    {inner}
                  </button>
                );
              })}
            </div>
          </section>

          {/* ---------- Chiffres ---------- */}
          <section className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <span className="grid size-9 place-items-center rounded-xl bg-pink/20 text-pink">
                <Heart className="size-[18px]" />
              </span>
              <p className="mt-3 font-display text-[32px] font-extrabold leading-none tracking-tight">{month.length}</p>
              <p className="mt-1 text-[13px] text-muted">interactions en {monthName()}</p>
            </Card>
            <Card className="p-4">
              <span className="grid size-9 place-items-center rounded-xl bg-tomato/20 text-tomato">
                <Star className="size-[18px]" />
              </span>
              <p className="mt-3 font-display text-[32px] font-extrabold leading-none tracking-tight">
                {stats.count ? stats.avg.toFixed(1).replace(".", ",") : "–"}
                <span className="text-[16px] text-muted"> /5</span>
              </p>
              <p className="mt-1 text-[13px] text-muted">{stats.recommend}% recommandent</p>
            </Card>
          </section>

          {/* ---------- Équipe ---------- */}
          <Card className="p-2">
            <div className="flex items-center justify-between px-3 pb-1 pt-3">
              <h2 className="font-display text-[18px] font-extrabold tracking-tight">Votre équipe</h2>
              <button onClick={() => setAddOpen(true)} className="font-display text-[14px] font-bold text-tomato">
                + Ajouter
              </button>
            </div>
            <ul>
              {team.map((e) => {
                const s = computeStats(feedbacks.filter((f) => f.employee_id === e.id));
                return (
                  <li key={e.id} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-cream">
                    <Link href={`/profil/${e.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar name={fullName(e)} src={e.photo_url} size={46} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-[15px] font-bold">{fullName(e)}</span>
                        <span className="block truncate text-[13px] text-muted">
                          {e.job_title} · {s.monthCount} mercis{s.count ? ` · ${s.avg.toFixed(1).replace(".", ",")}★` : ""}
                        </span>
                      </span>
                      <span className="text-right font-display text-[15px] font-extrabold tabular-nums">{euros(s.tipsMonth)}</span>
                    </Link>
                    <button
                      onClick={() => setQrFor(e)}
                      className="grid size-10 shrink-0 place-items-center rounded-xl bg-cream hover:bg-blush hover:text-tomato"
                      aria-label={`QR code de ${e.first_name}`}
                    >
                      <QrCode className="size-[18px]" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="px-3 pb-3 pt-1 text-[12px] text-muted">
              Chiffres privés. Ils ne doivent jamais servir seuls à sanctionner ou rémunérer un salarié.
            </p>
          </Card>
        </div>

        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          {/* ---------- Pourquoi les clients vous apprécient ---------- */}
          <Card className="p-5">
            <h2 className="font-display text-[18px] font-extrabold tracking-tight">Pourquoi vos clients vous apprécient</h2>
            {top && top.count > 0 && (
              <div className="mt-4 flex items-center gap-3 rounded-2xl bg-brand p-4 text-black">
                <Sparkles className="size-6 shrink-0" />
                <p className="text-[14.5px] leading-snug">
                  <b className="font-display text-[16px]">{top.label}</b> revient dans {top.pct}% des retours ce mois-ci.
                </p>
              </div>
            )}
            <div className="mt-5">
              <QualityBars items={(month.length ? monthStats : stats).qualities} />
            </div>
          </Card>

          {/* ---------- Avis récents ---------- */}
          <section id="avis" className="scroll-mt-20">
            <h2 className="mb-3 font-display text-[18px] font-extrabold tracking-tight">Avis récents</h2>
            <div className="grid gap-3">
              {feedbacks.slice(0, 6).map((f) => (
                <ReviewCard key={f.id} r={f} showPrivate canHide employeeName={team.find((e) => e.id === f.employee_id)?.first_name} />
              ))}
            </div>
          </section>
        </div>
      </div>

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
          <p className="mt-1 font-display text-3xl font-extrabold tracking-tight tracking-[0.2em]">{code}</p>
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
            Imprimez ce QR code sur son t-shirt ou son badge : les clients le scannent pour dire merci.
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
          {error && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-300">{error}</p>}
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
      <h1 className="font-display text-2xl font-extrabold tracking-tight">Votre établissement</h1>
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
        {error && <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-300">{error}</p>}
        <Button>Créer</Button>
      </form>
    </Card>
  );
}
