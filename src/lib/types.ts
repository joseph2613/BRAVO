export type Role = "membre" | "professionnel" | "restaurateur";

export const QUALITIES = [
  { key: "accueil", label: "Accueil" },
  { key: "sourire", label: "Sourire" },
  { key: "conseil", label: "Conseil" },
  { key: "rapidite", label: "Rapidité" },
  { key: "professionnalisme", label: "Professionnalisme" },
] as const;
export type Quality = (typeof QUALITIES)[number]["key"];
export const qualityLabel = (k: string) => QUALITIES.find((q) => q.key === k)?.label ?? k;

export type Profile = {
  id: string;
  role: Role;
  display_name: string;
  avatar_url: string | null;
  bio?: string | null;
};

export type Establishment = {
  id: string;
  owner_id: string;
  name: string;
  city: string | null;
  kind: string | null;
  cover_url?: string | null;
};

export type Employee = {
  id: string;
  establishment_id: string;
  profile_id: string | null;
  first_name: string;
  last_name: string | null;
  job_title: string;
  photo_url: string | null;
  active: boolean;
  started_at: string | null;
};

export type CareerStep = {
  id: string;
  employee_id: string;
  place: string;
  job_title: string;
  start_year: number | null;
  end_year: number | null;
};

export type Feedback = {
  id: string;
  employee_id: string;
  establishment_id: string;
  rating: number;
  qualities: string[];
  message: string | null;
  client_name: string | null;
  tip_cents: number;
  tip_status: "none" | "pending" | "paid" | "failed";
  public_consent: boolean;
  hidden: boolean;
  created_at: string;
};

export type PublicReview = Pick<
  Feedback,
  "id" | "employee_id" | "establishment_id" | "rating" | "qualities" | "message" | "client_name" | "created_at"
>;

export type PostKind = "photo" | "video" | "actu" | "avis";

export type Post = {
  id: string;
  author: Pick<Profile, "id" | "display_name" | "avatar_url" | "role">;
  establishment: Pick<Establishment, "id" | "name" | "city"> | null;
  kind: PostKind;
  body: string | null;
  image_url: string | null;
  video_url: string | null;
  review: (PublicReview & { employee_name: string }) | null;
  created_at: string;
  likes: number;
  liked: boolean;
  comments: number;
};

export type Comment = {
  id: string;
  post_id: string;
  author: Pick<Profile, "id" | "display_name" | "avatar_url">;
  body: string;
  created_at: string;
};

export type FeedbackInput = {
  employee_id: string;
  rating: number;
  qualities: string[];
  message: string;
  client_name: string;
  tip_cents: number;
  public_consent: boolean;
};

/** Seuls les pros de salle et les établissements publient. */
export const canPublish = (role: Role | undefined | null) => role === "professionnel" || role === "restaurateur";

export type StoryBg = "jaune" | "noir" | "blanc";
export type Story = {
  id: string;
  author: Pick<Profile, "id" | "display_name" | "avatar_url" | "role">;
  establishment: Pick<Establishment, "id" | "name" | "city"> | null;
  media_type: "image" | "video" | "text";
  media_url: string | null;
  body: string | null;
  bg: StoryBg;
  created_at: string;
  expires_at: string;
};
