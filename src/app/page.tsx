"use client";

import Link from "next/link";
import { ArrowRight, Building2, Camera, ConciergeBell, Heart, ScanLine, Star, Users } from "lucide-react";
import { Avatar, Burst, DemoBanner, Logo } from "@/components/ui";
import { useSession, homeFor } from "@/lib/session";

const SPACES = [
  {
    role: "membre",
    title: "Rejoindre la communauté",
    text: "Suivez vos serveurs et restaurants préférés, aimez, commentez.",
    icon: Users,
    tint: "bg-sage text-moss",
  },
  {
    role: "professionnel",
    title: "Je travaille en salle",
    text: "Mon profil, mes avis, mes pourboires et mon parcours.",
    icon: ConciergeBell,
    tint: "bg-blush text-tomato",
  },
  {
    role: "restaurateur",
    title: "Je gère un établissement",
    text: "Mon équipe, ses QR codes et ce que les clients apprécient.",
    icon: Building2,
    tint: "bg-[#f3e6c8] text-[#8a5a00]",
  },
];

const STEPS = [
  { icon: Camera, title: "Scannez", text: "le QR code de la personne qui vous a servi." },
  { icon: Star, title: "Notez", text: "son service et ce que vous avez apprécié." },
  { icon: Heart, title: "Remerciez", text: "d'un mot ou d'un pourboire, sans inscription." },
];

export default function Home() {
  const { user } = useSession();
  return (
    <>
      <DemoBanner />
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-5">
        <header className="flex items-center justify-between">
          <Logo />
          {user ? (
            <Link href={homeFor(user.role)} className="rounded-full bg-night px-4 py-2 text-sm font-semibold text-white">
              Mon espace
            </Link>
          ) : (
            <Link href="/connexion" className="rounded-full px-4 py-2 text-sm font-semibold text-ink/80 hover:bg-sand/60">
              Se connecter
            </Link>
          )}
        </header>

        <div className="mt-6 grid gap-6 lg:mt-10 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-10">
          {/* ---------- Bloc principal ---------- */}
          <section className="relative isolate overflow-hidden rounded-[36px] bg-night px-6 pb-7 pt-8 text-white shadow-float sm:px-10 sm:pt-12">
            <div className="absolute -right-24 -top-24 -z-10 size-80 rounded-full bg-tomato/45 blur-3xl" />
            <div className="absolute -bottom-32 -left-20 -z-10 size-72 rounded-full bg-coral/20 blur-3xl" />
            <Burst className="absolute -right-6 top-6 -z-10 size-44 rotate-12 text-tomato/25" />
            <p className="text-[13px] font-medium text-white/70">Le merci qui compte</p>
            <h1 className="mt-3 font-display text-[44px] font-semibold leading-[1.02] tracking-tight sm:text-6xl">
              Dites <em className="font-medium text-coral">bravo</em> à ceux qui vous servent.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75">
              Serveurs, barmans, chefs de rang : leur sourire mérite d&apos;être reconnu. BRAVO leur permet d&apos;être
              remerciés, et de le garder tout au long de leur carrière.
            </p>

            {/* Aperçu vivant d'un merci reçu */}
            <div className="mt-7 grid grid-cols-1 gap-2.5 [&>*]:min-w-0">
              <div className="flex animate-rise items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/10 backdrop-blur">
                <Avatar name="Sofia Martin" size={40} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">Camille a dit bravo à Sofia</p>
                  <p className="truncate text-[13px] text-white/65">« Un conseil vin parfait, on reviendra ! »</p>
                </div>
                <span className="rounded-full bg-tomato px-2.5 py-1 text-xs font-bold">+10 €</span>
              </div>
              <div className="ml-6 flex animate-rise items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10 [animation-delay:150ms]">
                <Avatar name="Karim Benali" size={32} />
                <p className="text-[13px] text-white/70">
                  Karim a reçu <b className="text-white">Sourire</b> et <b className="text-white">Conseil</b>
                </p>
              </div>
            </div>

            <Link
              href="/merci/sofia"
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-ink transition hover:bg-cream"
            >
              <ScanLine className="size-5 text-tomato" /> Voir ce que voit le client
            </Link>
          </section>

          <div className="grid gap-6">
            {/* ---------- 3 étapes ---------- */}
            <section className="grid grid-cols-3 gap-2.5">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <div
                  key={title}
                  className="animate-rise rounded-3xl border border-sand/70 bg-paper p-3.5 text-center shadow-card"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <span className="mx-auto grid size-10 place-items-center rounded-full bg-blush text-tomato">
                    <Icon className="size-[18px]" />
                  </span>
                  <h3 className="mt-2 font-display text-[17px] font-semibold">{title}</h3>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted">{text}</p>
                </div>
              ))}
            </section>

            {/* ---------- Choix de l'espace ---------- */}
            <section>
              <h2 className="mb-3 font-display text-2xl font-semibold">Choisissez votre espace</h2>
              <div className="grid gap-3">
                {SPACES.map(({ role, title, text, icon: Icon, tint }) => (
                  <Link
                    key={role}
                    href={`/inscription?role=${role}`}
                    className="group flex items-center gap-4 rounded-[26px] border border-sand/70 bg-paper p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-float"
                  >
                    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tint}`}>
                      <Icon className="size-[22px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{title}</span>
                      <span className="block text-[13.5px] leading-snug text-muted">{text}</span>
                    </span>
                    <ArrowRight className="size-5 shrink-0 text-tomato transition group-hover:translate-x-1" />
                  </Link>
                ))}
              </div>
              <p className="mt-5 text-center text-sm text-muted">
                Vous avez déjà un compte ?{" "}
                <Link href="/connexion" className="font-semibold text-ink underline decoration-tomato decoration-2 underline-offset-4">
                  Se connecter
                </Link>
              </p>
            </section>
          </div>
        </div>

        <footer className="mt-12 border-t border-sand pt-5 text-center text-[12.5px] text-muted">
          Pas de classement public · Avis affichés seulement avec l&apos;accord du client ·{" "}
          <Link href="/conditions" className="underline underline-offset-2">
            Conditions
          </Link>
        </footer>
      </div>
    </>
  );
}
