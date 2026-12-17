// Données d'exemple utilisées quand Supabase n'est pas encore branché (mode démo).
import type { CareerStep, Employee, Establishment, Feedback, Profile } from "./types";

export const DEMO_USERS: Record<string, Profile> = {
  "u-joseph": { id: "u-joseph", role: "restaurateur", display_name: "Joseph · Maison Lumière", avatar_url: null },
  "u-sofia": { id: "u-sofia", role: "professionnel", display_name: "Sofia Martin", avatar_url: null },
  "u-camille": { id: "u-camille", role: "membre", display_name: "Camille R.", avatar_url: null },
  "u-nina": { id: "u-nina", role: "professionnel", display_name: "Nina Lopez", avatar_url: null },
  "u-zinc": { id: "u-zinc", role: "restaurateur", display_name: "Le Petit Zinc", avatar_url: null },
  "u-hugo": { id: "u-hugo", role: "membre", display_name: "Hugo P.", avatar_url: null },
};

/** Le compte démo utilisé pour chaque espace. */
export const DEMO_LOGIN: Record<string, string> = {
  membre: "u-camille",
  professionnel: "u-sofia",
  restaurateur: "u-joseph",
};

export const DEMO_ESTABLISHMENTS: Establishment[] = [
  { id: "maison-lumiere", owner_id: "u-joseph", name: "Maison Lumière", city: "Toulouse", kind: "Bistrot" },
  { id: "petit-zinc", owner_id: "u-zinc", name: "Le Petit Zinc", city: "Bordeaux", kind: "Bar à vins" },
  { id: "fournil-rose", owner_id: "u-fournil", name: "Le Fournil Rose", city: "Toulouse", kind: "Boulangerie" },
  { id: "cafe-arcades", owner_id: "u-arcades", name: "Café des Arcades", city: "Lyon", kind: "Café" },
  { id: "vinyle-co", owner_id: "u-vinyle", name: "Vinyle & Co", city: "Bordeaux", kind: "Boutique" },
];

export const DEMO_EMPLOYEES: Employee[] = [
  { id: "ines", establishment_id: "fournil-rose", profile_id: null, first_name: "Inès", last_name: "Morel", job_title: "Vendeuse", photo_url: null, active: true, started_at: "2024-09-01" },
  { id: "malik", establishment_id: "cafe-arcades", profile_id: null, first_name: "Malik", last_name: "Haddad", job_title: "Barista", photo_url: null, active: true, started_at: "2023-05-15" },
  { id: "jules", establishment_id: "vinyle-co", profile_id: null, first_name: "Jules", last_name: "Perrin", job_title: "Conseiller de vente", photo_url: null, active: true, started_at: "2025-03-01" },
  { id: "sofia", establishment_id: "maison-lumiere", profile_id: "u-sofia", first_name: "Sofia", last_name: "Martin", job_title: "Cheffe de rang", photo_url: null, active: true, started_at: "2023-03-01" },
  { id: "karim", establishment_id: "maison-lumiere", profile_id: null, first_name: "Karim", last_name: "Benali", job_title: "Barman", photo_url: null, active: true, started_at: "2024-01-15" },
  { id: "lea", establishment_id: "maison-lumiere", profile_id: null, first_name: "Léa", last_name: "Dubois", job_title: "Serveuse", photo_url: null, active: true, started_at: "2024-06-01" },
  { id: "tom", establishment_id: "maison-lumiere", profile_id: null, first_name: "Tom", last_name: "Garcia", job_title: "Commis de salle", photo_url: null, active: true, started_at: "2025-02-10" },
  { id: "nina", establishment_id: "petit-zinc", profile_id: "u-nina", first_name: "Nina", last_name: "Lopez", job_title: "Sommelière", photo_url: null, active: true, started_at: "2022-09-01" },
];

export const DEMO_CAREER: CareerStep[] = [
  { id: "c1", employee_id: "sofia", place: "Le Comptoir des Carmes · Toulouse", job_title: "Serveuse", start_year: 2019, end_year: 2021 },
  { id: "c2", employee_id: "sofia", place: "Brasserie du Capitole · Toulouse", job_title: "Cheffe de rang", start_year: 2021, end_year: 2023 },
  { id: "c3", employee_id: "karim", place: "Bar Saint-Pierre · Toulouse", job_title: "Barman", start_year: 2020, end_year: 2023 },
  { id: "c4", employee_id: "nina", place: "Cave Chartrons · Bordeaux", job_title: "Caviste", start_year: 2018, end_year: 2022 },
];

const MESSAGES: Record<string, string[]> = {
  sofia: [
    "Sofia nous a conseillé un vin parfait, on reviendra pour elle !",
    "Attentionnée du début à la fin, et toujours avec le sourire.",
    "Elle a géré l'allergie de ma fille avec beaucoup de soin. Merci.",
    "Service impeccable malgré une salle pleine.",
  ],
  karim: [
    "Le meilleur spritz de Toulouse, et toujours le mot pour rire.",
    "Karim a créé un cocktail sur mesure pour notre anniversaire.",
  ],
  lea: [
    "Léa a rendu l'anniversaire de ma mère inoubliable.",
    "Très douce et à l'écoute, on s'est sentis attendus.",
  ],
  tom: ["Rapide et efficace, rien à redire."],
  nina: ["Nina connaît ses vins sur le bout des doigts. Une vraie passeuse."],
};
const NAMES = ["Camille", "Hugo", "Inès", "Paul", "Manon", "Yanis", "Chloé", "Lucas", "Sarah", "Nathan", null, null];
const QUAL = ["accueil", "sourire", "conseil", "rapidite", "professionnalisme"];

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

function makeFeedbacks(): Feedback[] {
  const r = rng(42);
  const weights: Record<string, number> = { sofia: 26, karim: 18, lea: 15, tom: 9, nina: 14 };
  const out: Feedback[] = [];
  let i = 0;
  for (const emp of DEMO_EMPLOYEES) {
    const msgs = MESSAGES[emp.id] ?? [];
    for (let k = 0; k < weights[emp.id]; k++) {
      const daysAgo = Math.floor(r() * r() * 55);
      const date = new Date(Date.now() - daysAgo * 86400000 - Math.floor(r() * 10) * 3600000);
      const rating = r() < 0.72 ? 5 : r() < 0.8 ? 4 : 3;
      const qs = QUAL.filter((q, idx) => r() < (emp.id === "karim" && q === "conseil" ? 0.8 : idx === k % 5 ? 0.9 : 0.35));
      const msg = k < msgs.length ? msgs[k] : null;
      const tipRoll = r();
      const tip = tipRoll < 0.35 ? 0 : tipRoll < 0.65 ? 500 : tipRoll < 0.9 ? 1000 : 2000;
      out.push({
        id: `f${++i}`,
        employee_id: emp.id,
        establishment_id: emp.establishment_id,
        rating,
        qualities: qs.length ? qs : ["sourire"],
        message: msg,
        client_name: msg ? NAMES[Math.floor(r() * NAMES.length)] ?? "Un client" : null,
        tip_cents: tip,
        tip_status: tip ? "paid" : "none",
        public_consent: !!msg && rating >= 4,
        hidden: false,
        created_at: date.toISOString(),
      });
    }
  }
  return out.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export const DEMO_FEEDBACKS: Feedback[] = makeFeedbacks();

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600000).toISOString();

export type DemoPost = {
  id: string;
  author_id: string;
  establishment_id: string | null;
  kind: "photo" | "video" | "actu" | "avis";
  body: string | null;
  image_url: string | null;
  video_url?: string | null;
  feedback_id: string | null;
  created_at: string;
};

const firstPublic = (emp: string) => DEMO_FEEDBACKS.find((f) => f.employee_id === emp && f.public_consent)?.id ?? null;

export const DEMO_POSTS: DemoPost[] = [
  { id: "p0", author_id: "u-nina", establishment_id: "petit-zinc", kind: "video", body: "Le cocktail de la semaine, secoué avec amour. Qui vient goûter ?", image_url: null, video_url: "/demo/cocktail.mp4", feedback_id: null, created_at: hoursAgo(1.5) },
  { id: "p1", author_id: "u-joseph", establishment_id: "maison-lumiere", kind: "photo", body: "Nouvelle carte d'hiver dès ce soir : velouté de potimarron, magret aux figues. Toute l'équipe vous attend.", image_url: "demo:plat", feedback_id: null, created_at: hoursAgo(3) },
  { id: "p2", author_id: "u-sofia", establishment_id: "maison-lumiere", kind: "actu", body: "Deux ans aujourd'hui à Maison Lumière. Merci à tous les clients qui prennent le temps de dire bravo, ça porte vraiment.", image_url: null, feedback_id: null, created_at: hoursAgo(7) },
  { id: "p3", author_id: "u-zinc", establishment_id: "petit-zinc", kind: "avis", body: "Un retour qui fait chaud au cœur, partagé avec l'accord du client.", image_url: null, feedback_id: firstPublic("nina"), created_at: hoursAgo(20) },
  { id: "p4", author_id: "u-nina", establishment_id: "petit-zinc", kind: "photo", body: "Dégustation de vins nature jeudi soir. On vous garde une place au comptoir ?", image_url: "demo:vin", feedback_id: null, created_at: hoursAgo(28) },
  { id: "p5", author_id: "u-joseph", establishment_id: "maison-lumiere", kind: "avis", body: "Merci Karim !", image_url: null, feedback_id: firstPublic("karim"), created_at: hoursAgo(40) },
  { id: "p6", author_id: "u-joseph", establishment_id: "maison-lumiere", kind: "photo", body: "Samedi soir, 120 couverts et que des sourires. Bravo l'équipe.", image_url: "demo:salle", feedback_id: null, created_at: hoursAgo(52) },
  { id: "p8", author_id: "u-zinc", establishment_id: "petit-zinc", kind: "photo", body: "La terrasse est chauffée, le vin aussi (enfin presque).", image_url: "demo:terrasse", feedback_id: null, created_at: hoursAgo(96) },
];

export const DEMO_LIKES: { post_id: string; user_id: string }[] = [
  ...["u-sofia", "u-camille", "u-hugo", "u-nina"].map((u) => ({ post_id: "p1", user_id: u })),
  ...["u-joseph", "u-camille", "u-hugo"].map((u) => ({ post_id: "p2", user_id: u })),
  ...["u-joseph", "u-sofia", "u-hugo", "u-camille", "u-nina"].map((u) => ({ post_id: "p3", user_id: u })),
  ...["u-hugo", "u-zinc"].map((u) => ({ post_id: "p4", user_id: u })),
  ...["u-sofia", "u-hugo"].map((u) => ({ post_id: "p5", user_id: u })),
  ...["u-sofia", "u-nina", "u-hugo"].map((u) => ({ post_id: "p6", user_id: u })),
];

export const DEMO_COMMENTS = [
  { id: "m1", post_id: "p1", author_id: "u-camille", body: "Le magret aux figues, j'arrive !", created_at: hoursAgo(2) },
  { id: "m2", post_id: "p2", author_id: "u-joseph", body: "Deux ans de bonheur. Merci Sofia ❤", created_at: hoursAgo(6) },
  { id: "m3", post_id: "p2", author_id: "u-hugo", body: "Toujours un plaisir d'être servi par toi.", created_at: hoursAgo(5) },
];

export const DEMO_FOLLOWS = [
  { follower_id: "u-camille", followed_establishment_id: "maison-lumiere", followed_profile_id: null },
  { follower_id: "u-sofia", followed_establishment_id: "petit-zinc", followed_profile_id: null },
  { follower_id: "u-joseph", followed_establishment_id: null, followed_profile_id: "u-nina" },
];

export type DemoStory = {
  id: string;
  author_id: string;
  establishment_id: string | null;
  media_type: "image" | "video" | "text";
  media_url: string | null;
  body: string | null;
  bg: "jaune" | "noir" | "blanc";
  created_at: string;
};

export const DEMO_STORIES: DemoStory[] = [
  { id: "s1", author_id: "u-nina", establishment_id: "petit-zinc", media_type: "video", media_url: "/demo/story-cocktail.mp4", body: "Happy hour 18 h – 20 h", bg: "noir", created_at: hoursAgo(2) },
  { id: "s2", author_id: "u-sofia", establishment_id: "maison-lumiere", media_type: "text", media_url: null, body: "Complet ce soir ! Merci à tous, on vous attend demain dès 19 h.", bg: "jaune", created_at: hoursAgo(4) },
  { id: "s3", author_id: "u-joseph", establishment_id: "maison-lumiere", media_type: "image", media_url: "demo:plat", body: "Le plat du jour", bg: "blanc", created_at: hoursAgo(5) },
  { id: "s4", author_id: "u-joseph", establishment_id: "maison-lumiere", media_type: "text", media_url: null, body: "On recrute un·e commis de salle. Écrivez-nous !", bg: "noir", created_at: hoursAgo(6) },
];
