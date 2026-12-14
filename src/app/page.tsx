"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Building2, ConciergeBell, Heart, ScanLine, Star, Users } from "lucide-react";
import { Avatar, DemoBanner, Logo, cx } from "@/components/ui";
import { useSession, homeFor } from "@/lib/session";

const SPACES = [
  {
    role: "membre",
    title: "Rejoindre la communauté",
    text: "Suivez vos serveurs et restaurants préférés, aimez, commentez.",
    icon: Users,
    tile: "bg-paper text-ink shadow-card",
    chip: "bg-sage text-moss",
  },
  {
    role: "professionnel",
    title: "Je travaille en salle",
    text: "Mon profil, mes avis, mes pourboires et mon parcours.",
    icon: ConciergeBell,
    tile: "bg-brand text-black",
    chip: "bg-black/10 text-black",
  },
  {
    role: "restaurateur",
    title: "Je gère un établissement",
    text: "Mon équipe, ses QR codes et ce que les clients apprécient.",
    icon: Building2,
    tile: "bg-night text-white ring-1 ring-sand",
    chip: "bg-white/10 text-coral",
  },
];

const WORDS = ["Accueil", "Sourire", "Conseil", "Rapidité", "Professionnalisme", "Merci Sofia", "Merci Karim", "Top service"];

export default function Home() {
  const { user } = useSession();
  return (
    <>
      <DemoBanner />
      <div className="overflow-x-clip">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-4">
          <header className="flex items-center justify-between">
            <Logo />
            {user ? (
              <Link href={homeFor(user.role)} className="rounded-xl bg-ink px-4 py-2.5 font-display text-sm font-bold text-black">
                Mon espace
              </Link>
            ) : (
              <Link href="/connexion" className="rounded-xl bg-paper px-4 py-2.5 font-display text-sm font-bold shadow-card">
                Se connecter
              </Link>
            )}
          </header>

          <div className="mt-8 grid items-center gap-12 lg:mt-14 lg:grid-cols-[1fr_0.9fr]">
            {/* ---------- Texte ---------- */}
            <section className="animate-rise">
              <span className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 text-[12.5px] font-semibold shadow-card">
                <span className="size-2 rounded-full bg-tomato" /> Le pourboire qui fait plaisir
              </span>
              <h1 className="mt-5 font-display text-[46px] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-[68px]">
                Dites <span className="text-gradient">merci</span> à ceux qui vous servent.
              </h1>
              <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-ink/70">
                Un QR code sur le t-shirt, 30 secondes pour noter, remercier ou laisser un pourboire. Et une reconnaissance qui suit chaque
                serveur tout au long de sa carrière.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/merci/sofia"
                  className="inline-flex items-center gap-2 rounded-2xl bg-ink px-6 py-3.5 font-display text-[15px] font-bold text-black transition hover:bg-white active:scale-[0.98]"
                >
                  <ScanLine className="size-5 text-coral" /> Essayer comme un client
                </Link>
                <a
                  href="#espaces"
                  className="inline-flex items-center gap-2 rounded-2xl bg-paper px-6 py-3.5 font-display text-[15px] font-bold shadow-card transition active:scale-[0.98]"
                >
                  Créer mon espace <ArrowRight className="size-4" />
                </a>
              </div>
              <div className="mt-7 flex items-center gap-3">
                <div className="flex -space-x-2.5">
                  {["Sofia M", "Karim B", "Léa D", "Nina L"].map((n) => (
                    <span key={n} className="rounded-full ring-[3px] ring-cream">
                      <Avatar name={n} size={34} />
                    </span>
                  ))}
                </div>
                <p className="text-[13.5px] text-muted">
                  <b className="text-ink">Sans inscription</b> pour le client · sans classement public
                </p>
              </div>
            </section>

            {/* ---------- Téléphone ---------- */}
            <section className="relative mx-auto w-full max-w-[300px] animate-rise [animation-delay:120ms]" aria-label="Aperçu de l'application">
              <div className="absolute inset-x-6 top-10 -z-10 h-72 rounded-full bg-tomato/15 blur-[80px]" />
              <div className="rounded-[46px] bg-night p-3 shadow-float ring-1 ring-black/5">
                <div className="relative overflow-hidden rounded-[36px] bg-night">
                  <div className="absolute left-1/2 top-2 z-10 h-6 w-24 -translate-x-1/2 rounded-full bg-black" />
                  <div className="relative isolate px-5 pb-6 pt-12 text-center text-white">
                    <div className="absolute left-1/2 top-16 -z-10 size-44 -translate-x-1/2 rounded-full bg-tomato/15 blur-3xl" />
                    <Avatar name="Sofia Martin" size={76} story />
                    <p className="mt-3 text-[11px] text-white/60">Vous venez d&apos;être servi par</p>
                    <p className="font-display text-[30px] font-extrabold leading-tight">Sofia</p>
                    <p className="text-[11px] text-white/50">Cheffe de rang · Toulouse</p>
                  </div>
                  <div className="rounded-t-[28px] bg-cream px-4 pb-5 pt-5">
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} className="size-7 fill-amber text-amber" strokeWidth={1.2} />
                      ))}
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-1.5">
                      {["Sourire", "Conseil"].map((q) => (
                        <span key={q} className="rounded-xl bg-ink px-3 py-2.5 text-center font-display text-[12px] font-bold text-black">
                          {q}
                        </span>
                      ))}
                    </div>
                    <div className="mt-3 rounded-2xl bg-paper p-3 text-center shadow-card">
                      <p className="text-[10px] font-bold text-muted">Pourboire</p>
                      <p className="font-display text-[30px] font-extrabold leading-none">10 €</p>
                    </div>
                    <div className="mt-3 rounded-xl bg-ink py-3 text-center font-display text-[12.5px] font-bold text-black">Envoyer mon merci</div>
                  </div>
                </div>
              </div>
              {/* bulles flottantes */}
              <div className="absolute -left-5 top-24 flex items-center gap-2 rounded-2xl bg-paper p-2.5 pr-4 shadow-float [animation:floaty_4s_ease-in-out_infinite] sm:-left-14">
                <span className="grid size-9 place-items-center rounded-xl bg-brand text-black">
                  <Heart className="size-4 fill-white" />
                </span>
                <div className="leading-tight">
                  <p className="font-display text-[13px] font-bold">+10 € pour Sofia</p>
                  <p className="text-[11px] text-muted">de Camille · à l&apos;instant</p>
                </div>
              </div>
              <div className="absolute -right-3 bottom-28 rounded-2xl bg-paper px-3.5 py-2.5 shadow-float [animation:floaty_5s_ease-in-out_1s_infinite] sm:-right-12">
                <p className="font-display text-[13px] font-bold">Sourire ×12</p>
                <p className="text-[11px] text-muted">cette semaine</p>
              </div>
            </section>
          </div>
        </div>

        {/* ---------- Bandeau défilant ---------- */}
        <div className="border-y border-sand bg-paper py-3.5" aria-hidden>
          <div className="flex w-max [animation:marquee_28s_linear_infinite]">
            {[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => (
              <span key={i} className="flex items-center gap-4 px-4 font-display text-[18px] font-extrabold tracking-tight text-ink/80">
                {w} <span className="text-tomato">✺</span>
              </span>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 pb-12 pt-12">
          {/* ---------- Espaces ---------- */}
          <section id="espaces" className="scroll-mt-6">
            <h2 className="font-display text-[30px] font-extrabold leading-tight tracking-tight sm:text-[40px]">Choisissez votre espace</h2>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {SPACES.map(({ role, title, text, icon: Icon, tile, chip }) => (
                <Link
                  key={role}
                  href={`/inscription?role=${role}`}
                  className={cx(
                    "group relative flex min-h-[170px] flex-col justify-between overflow-hidden rounded-[28px] p-5 transition hover:-translate-y-1 active:scale-[0.99]",
                    tile,
                  )}
                >
                  <div className="flex items-start justify-between">
                    <span className={cx("grid size-12 place-items-center rounded-2xl", chip)}>
                      <Icon className="size-6" />
                    </span>
                    <ArrowUpRight className="size-6 opacity-70 transition group-hover:opacity-100" />
                  </div>
                  <div>
                    <p className="mt-6 font-display text-[21px] font-extrabold leading-tight tracking-tight">{title}</p>
                    <p className="mt-1 text-[14px] leading-snug opacity-75">{text}</p>
                  </div>
                </Link>
              ))}
            </div>
            <p className="mt-6 text-center text-[14px] text-muted">
              Vous avez déjà un compte ?{" "}
              <Link href="/connexion" className="font-display font-bold text-ink underline decoration-tomato decoration-2 underline-offset-4">
                Se connecter
              </Link>
            </p>
          </section>

          {/* ---------- Comment ça marche ---------- */}
          <section className="mt-14 grid gap-3 sm:grid-cols-3">
            {[
              { n: "1", t: "Scannez", d: "le QR code sur le t-shirt de la personne qui vous a servi." },
              { n: "2", t: "Notez", d: "son service et ce que vous avez apprécié." },
              { n: "3", t: "Remerciez", d: "d'un mot ou d'un pourboire, sans créer de compte." },
            ].map((s) => (
              <div key={s.n} className="flex gap-4 rounded-3xl bg-paper p-5 shadow-card">
                <span className="font-display text-[40px] font-extrabold leading-none text-gradient">{s.n}</span>
                <div>
                  <p className="font-display text-[17px] font-extrabold">{s.t}</p>
                  <p className="mt-0.5 text-[14px] leading-snug text-muted">{s.d}</p>
                </div>
              </div>
            ))}
          </section>

          <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-6 text-[12.5px] text-muted">
            <Logo />
            <p>
              Pas de classement public · Avis affichés seulement avec l&apos;accord du client ·{" "}
              <Link href="/conditions" className="underline underline-offset-2">
                Conditions
              </Link>
            </p>
          </footer>
        </div>
      </div>
    </>
  );
}
