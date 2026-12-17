"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { AppFrame, Button, Card, Spinner } from "@/components/ui";
import { Field } from "@/components/AuthCard";
import { claimEmployee, getEmployeeForProfile } from "@/lib/api";
import { homeFor, useSession } from "@/lib/session";

// "Mon profil" : envoie l'employé vers sa fiche, ou lui demande son code s'il n'est pas encore relié.
export default function Moi() {
  const { user, loading } = useSession();
  const router = useRouter();
  const [missing, setMissing] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) return router.replace("/connexion");
    if (user.role !== "professionnel") return router.replace(homeFor(user.role));
    getEmployeeForProfile(user.id).then((e) => (e ? router.replace(`/profil/${e.id}${location.search}`) : setMissing(true)));
  }, [user, loading, router]);

  if (!missing) return <AppFrame><Spinner /></AppFrame>;
  return (
    <AppFrame>
      <Card className="p-6">
        <span className="grid size-12 place-items-center rounded-2xl bg-blush text-ink">
          <KeyRound className="size-6" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Reliez votre QR code</h1>
        <p className="mt-1 text-muted">
          Votre responsable vous a ajouté dans Hapicy et vous a donné un code à 6 caractères. Saisissez-le pour retrouver vos avis et vos
          pourboires.
        </p>
        <form
          className="mt-5 grid gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            try {
              const id = await claimEmployee(user!.id, code);
              router.replace(`/profil/${id}`);
            } catch (err) {
              setError((err as Error).message);
            }
          }}
        >
          <Field label="Code d'invitation" value={code} onChange={(v) => setCode(v.toUpperCase())} placeholder="AB12CD" maxLength={6} />
          {error && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <Button>Relier mon profil</Button>
        </form>
      </Card>
    </AppFrame>
  );
}
