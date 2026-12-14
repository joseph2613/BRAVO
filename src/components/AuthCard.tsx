"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2, ConciergeBell, Sparkles, Users } from "lucide-react";
import { BackButton, Button, DemoBanner, Logo, cx } from "@/components/ui";
import { homeFor, useSession } from "@/lib/session";
import type { Role } from "@/lib/types";

export const ROLE_INFO: Record<Role, { title: string; short: string; icon: typeof Users; perks: string[] }> = {
  membre: {
    title: "Rejoindre la communauté",
    short: "Membre",
    icon: Users,
    perks: ["Suivez vos serveurs et restaurants préférés", "Aimez et commentez leurs publications"],
  },
  professionnel: {
    title: "Je travaille en salle",
    short: "Professionnel·le de salle",
    icon: ConciergeBell,
    perks: ["Vos pourboires, visibles par vous seul", "Vos avis et ce que les clients aiment chez vous", "Votre parcours, qui vous suit d'un établissement à l'autre"],
  },
  restaurateur: {
    title: "Je gère un établissement",
    short: "Établissement",
    icon: Building2,
    perks: ["Les QR codes de toute votre équipe", "Ce que vos clients apprécient", "Les pourboires distribués chaque mois"],
  },
};

export function AuthCard({ mode, role }: { mode: "signup" | "login"; role: Role }) {
  const { demo, signIn, signUp, signInDemo } = useSession();
  const router = useRouter();
  const [chosen, setChosen] = useState<Role>(role);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const info = ROLE_INFO[chosen];
  const Icon = info.icon;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      if (mode === "signup") {
        const { needsConfirm } = await signUp(email, password, chosen, name);
        if (needsConfirm) {
          setMsg({ ok: true, text: "Presque fini : cliquez sur le lien reçu par e-mail pour activer votre compte." });
          return;
        }
      } else {
        await signIn(email, password);
      }
      router.push(mode === "signup" ? homeFor(chosen) : "/compte");
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  function enterDemo(r: Role) {
    signInDemo(r);
    router.push(homeFor(r));
  }

  return (
    <>
      <DemoBanner />
      <div className="mx-auto grid min-h-[calc(100dvh-28px)] max-w-md content-start gap-6 px-4 py-6">
        <div className="flex items-center gap-1">
          <BackButton fallback="/" />
          <Logo />
        </div>
        <div>
          <h1 className="font-display text-[34px] font-extrabold tracking-tight leading-tight">
            {mode === "signup" ? "Créer mon compte" : "Bon retour parmi nous"}
          </h1>
          <p className="mt-1 text-muted">
            {mode === "signup" ? "Gratuit, en moins d'une minute." : "Connectez-vous pour retrouver votre espace."}
          </p>
        </div>

        {mode === "signup" && (
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Type de compte">
            {(Object.keys(ROLE_INFO) as Role[]).map((r) => {
              const I = ROLE_INFO[r].icon;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={chosen === r}
                  onClick={() => setChosen(r)}
                  className={cx(
                    "flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center font-display text-[12.5px] font-bold leading-tight transition",
                    chosen === r ? "bg-ink text-black" : "bg-paper text-ink/80 shadow-card",
                  )}
                >
                  <I className="size-5" />
                  {ROLE_INFO[r].short}
                </button>
              );
            })}
          </div>
        )}

        {mode === "signup" && (
          <div className="rounded-3xl bg-blush/60 p-4">
            <p className="flex items-center gap-2 font-semibold">
              <Icon className="size-4 text-tomato" /> {info.title}
            </p>
            <ul className="mt-2 grid gap-1 text-[14px] text-ink/75">
              {info.perks.map((p) => (
                <li key={p}>· {p}</li>
              ))}
            </ul>
          </div>
        )}

        {demo ? (
          <div className="grid gap-3 rounded-3xl border border-dashed border-tomato/40 bg-paper p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-tomato" /> Mode démo
            </p>
            <p className="text-[14px] text-muted">
              Supabase n&apos;est pas encore branché. Entrez directement dans un espace avec un compte d&apos;exemple.
            </p>
            {mode === "signup" ? (
              <Button onClick={() => enterDemo(chosen)}>Entrer comme « {info.short} »</Button>
            ) : (
              <div className="grid gap-2">
                {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
                  <Button key={r} variant={r === "restaurateur" ? "primary" : "ghost"} onClick={() => enterDemo(r)}>
                    {ROLE_INFO[r].short}
                  </Button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-3">
            {mode === "signup" && (
              <Field label={chosen === "restaurateur" ? "Votre prénom" : "Prénom et nom"} value={name} onChange={setName} autoComplete="name" />
            )}
            <Field label="E-mail" type="email" value={email} onChange={setEmail} autoComplete="email" />
            <Field
              label="Mot de passe"
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              minLength={6}
            />
            {msg && (
              <p className={cx("rounded-2xl px-4 py-3 text-sm", msg.ok ? "bg-sage text-moss" : "bg-red-500/15 text-red-300")}>
                {msg.text}
              </p>
            )}
            <Button disabled={busy}>{busy ? "Un instant…" : mode === "signup" ? "Créer mon compte" : "Se connecter"}</Button>
          </form>
        )}

        <p className="text-center text-sm text-muted">
          {mode === "signup" ? (
            <>
              Déjà inscrit ? <Link href="/connexion" className="font-semibold text-ink underline underline-offset-4">Se connecter</Link>
            </>
          ) : (
            <>
              Pas encore de compte ? <Link href="/inscription" className="font-semibold text-ink underline underline-offset-4">Créer un compte</Link>
            </>
          )}
        </p>
        {mode === "signup" && (
          <p className="text-center text-[12px] text-muted">
            En créant un compte, vous acceptez les <Link href="/conditions" className="underline">conditions d&apos;utilisation</Link>.
          </p>
        )}
      </div>
    </>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
  multiline,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  multiline?: boolean;
  autoComplete?: string;
  minLength?: number;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
}) {
  const cls =
    "w-full rounded-2xl bg-paper px-4 py-3.5 text-[16px] shadow-card outline-none transition placeholder:text-muted/60 focus:ring-2 focus:ring-ink";
  return (
    <label className="grid gap-1.5">
      <span className="text-[13px] font-semibold text-ink/80">{label}</span>
      {multiline ? (
        <textarea rows={3} className={cls} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      ) : (
        <input type={type} className={cls} value={value} onChange={(e) => onChange(e.target.value)} required={rest.required ?? true} {...rest} />
      )}
    </label>
  );
}
