import { AppFrame } from "@/components/ui";

export const metadata = { title: "Conditions d'utilisation · Hapicy" };

const RULES = [
  {
    t: "Pas de classement public",
    d: "Hapicy n'affiche aucun classement des serveurs ou des établissements. Chacun voit sa propre progression, pas celle des autres.",
  },
  {
    t: "Des avis publics seulement avec accord",
    d: "Un avis n'est publié que s'il est positif (4 ou 5 étoiles) et que le client a coché la case d'accord. Les autres retours restent privés : seuls le salarié concerné et son responsable les voient.",
  },
  {
    t: "Les notes ne sont jamais le seul critère",
    d: "Les notes et retours clients ne peuvent jamais être utilisés comme seul critère de sanction, d'évaluation, de licenciement ou de rémunération d'un salarié. L'établissement qui utilise Hapicy s'y engage.",
  },
  {
    t: "Signalement des commentaires",
    d: "Tout commentaire ou publication peut être signalé. Un commentaire signalé est examiné et peut être masqué par le responsable de l'établissement ou par Hapicy.",
  },
  {
    t: "Les pourboires appartiennent au salarié",
    d: "Le montant des pourboires reçus est visible uniquement par le salarié concerné et, pour le total distribué, par son établissement. Les modalités de paiement seront précisées à l'ouverture des paiements en ligne.",
  },
  {
    t: "Sans inscription pour les clients",
    d: "Un client peut noter et remercier sans créer de compte. Le prénom et le message sont facultatifs.",
  },
];

export default function Conditions() {
  return (
    <AppFrame>
      <h1 className="font-display text-[34px] font-extrabold tracking-tight leading-tight">Conditions d&apos;utilisation</h1>
      <p className="mt-2 text-muted">Les règles qui protègent celles et ceux qui font vivre la salle. Version de travail, à faire relire par un juriste.</p>
      <ol className="mt-6 grid gap-3">
        {RULES.map((r, i) => (
          <li key={r.t} className="rounded-3xl border border-sand/70 bg-paper p-5">
            <p className="font-display text-lg font-extrabold tracking-tight">
              <span className="mr-2 text-tomato">{i + 1}.</span>
              {r.t}
            </p>
            <p className="mt-1 text-[15px] leading-relaxed text-ink/80">{r.d}</p>
          </li>
        ))}
      </ol>
    </AppFrame>
  );
}
