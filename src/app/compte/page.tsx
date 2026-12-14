"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, RotateCcw } from "lucide-react";
import { AppFrame, Avatar, Button, Card, Spinner } from "@/components/ui";
import { ROLE_INFO } from "@/components/AuthCard";
import { homeFor, useSession } from "@/lib/session";
import { resetDemo } from "@/lib/api";
import type { Role } from "@/lib/types";

export default function Compte() {
  const { user, loading, demo, signOut, signInDemo } = useSession();
  const router = useRouter();
  if (loading) return <AppFrame><Spinner /></AppFrame>;
  if (!user) {
    return (
      <AppFrame>
        <Card className="p-6 text-center">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">Vous n&apos;êtes pas connecté</h1>
          <p className="mt-1 text-muted">Connectez-vous pour retrouver votre espace.</p>
          <div className="mt-5 grid gap-2">
            <Button onClick={() => router.push("/connexion")}>Se connecter</Button>
            <Button variant="ghost" onClick={() => router.push("/inscription")}>Créer un compte</Button>
          </div>
        </Card>
      </AppFrame>
    );
  }
  return (
    <AppFrame>
      <Card className="flex items-center gap-4 p-5">
        <Avatar name={user.display_name} src={user.avatar_url} size={56} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-xl font-extrabold tracking-tight">{user.display_name}</p>
          <p className="text-sm text-muted">{ROLE_INFO[user.role].short}</p>
        </div>
      </Card>
      <Link href={homeFor(user.role)} className="mt-3 flex items-center justify-between rounded-3xl bg-night p-5 text-white">
        <span className="font-semibold">Aller à mon espace</span>
        <ArrowRight className="size-5 text-coral" />
      </Link>

      {demo && (
        <Card className="mt-6 p-5">
          <h2 className="font-display text-lg font-extrabold tracking-tight">Changer d&apos;espace (démo)</h2>
          <p className="mt-1 text-sm text-muted">Pour tester chaque type de compte.</p>
          <div className="mt-4 grid gap-2">
            {(Object.keys(ROLE_INFO) as Role[]).map((r) => (
              <Button
                key={r}
                variant={user.role === r ? "dark" : "ghost"}
                onClick={() => {
                  signInDemo(r);
                  router.push(homeFor(r));
                }}
              >
                {ROLE_INFO[r].short}
              </Button>
            ))}
          </div>
          <button
            onClick={() => {
              resetDemo();
              location.reload();
            }}
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-muted underline-offset-4 hover:underline"
          >
            <RotateCcw className="size-4" /> Remettre les données d&apos;exemple à zéro
          </button>
        </Card>
      )}

      <Button
        variant="ghost"
        className="mt-6 w-full"
        onClick={async () => {
          await signOut();
          router.push("/");
        }}
      >
        <LogOut className="size-4" /> Se déconnecter
      </Button>
    </AppFrame>
  );
}
