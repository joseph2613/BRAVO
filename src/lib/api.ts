// Toutes les lectures / écritures de données passent par ce fichier.
// - Avec Supabase configuré : vraies requêtes (protégées par les règles RLS).
// - Sans Supabase : "mode démo", les données d'exemple sont gardées dans le navigateur.
import { hasSupabase, sb, supabaseAnonKey, supabaseUrl } from "./supabase";
import {
  DEMO_CAREER,
  DEMO_COMMENTS,
  DEMO_EMPLOYEES,
  DEMO_ESTABLISHMENTS,
  DEMO_FEEDBACKS,
  DEMO_FOLLOWS,
  DEMO_LIKES,
  DEMO_POSTS,
  DEMO_STORIES,
  DEMO_USERS,
  type DemoPost,
  type DemoStory,
} from "./demo-data";
import type {
  CareerStep,
  Comment,
  Employee,
  Establishment,
  Feedback,
  FeedbackInput,
  Post,
  PostKind,
  Profile,
  PublicReview,
  Story,
  StoryBg,
} from "./types";
import { canPublish } from "./types";

/* ------------------------------------------------------------------ */
/* Mode démo : petite base gardée dans le navigateur (localStorage)     */
/* ------------------------------------------------------------------ */
type DemoDb = {
  users: Record<string, Profile>;
  establishments: Establishment[];
  employees: Employee[];
  career: CareerStep[];
  feedbacks: Feedback[];
  posts: DemoPost[];
  stories: DemoStory[];
  likes: { post_id: string; user_id: string }[];
  comments: { id: string; post_id: string; author_id: string; body: string; created_at: string }[];
  follows: { follower_id: string; followed_establishment_id: string | null; followed_profile_id: string | null }[];
  reports: { id: string; target: string; reason: string }[];
};
const KEY = "bravo-demo-db-v4";
let memo: DemoDb | null = null;

function fresh(): DemoDb {
  return structuredClone({
    users: DEMO_USERS,
    establishments: DEMO_ESTABLISHMENTS,
    employees: DEMO_EMPLOYEES,
    career: DEMO_CAREER,
    feedbacks: DEMO_FEEDBACKS,
    posts: DEMO_POSTS,
    stories: DEMO_STORIES,
    likes: DEMO_LIKES,
    comments: DEMO_COMMENTS,
    follows: DEMO_FOLLOWS,
    reports: [],
  });
}
function db(): DemoDb {
  if (memo) return memo;
  try {
    const raw = localStorage.getItem(KEY);
    memo = raw ? (JSON.parse(raw) as DemoDb) : fresh();
  } catch {
    memo = fresh();
  }
  return memo!;
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(memo));
  } catch {
    /* navigateur sans stockage : la démo reste en mémoire */
  }
}
export function resetDemo() {
  memo = fresh();
  save();
}
const uid = () => Math.random().toString(36).slice(2, 10);
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));
const toPublic = (f: Feedback): PublicReview => ({
  id: f.id,
  employee_id: f.employee_id,
  establishment_id: f.establishment_id,
  rating: f.rating,
  qualities: f.qualities,
  message: f.message,
  client_name: f.client_name,
  created_at: f.created_at,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function check(res: { data: any; error: { message: string } | null }): any {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

/* ------------------------------------------------------------------ */
/* Profils & établissements                                            */
/* ------------------------------------------------------------------ */
export async function getProfile(id: string): Promise<Profile | null> {
  if (!hasSupabase) return wait(db().users[id] ?? null);
  return check(await sb().from("profiles").select("*").eq("id", id).maybeSingle());
}

export async function getEstablishment(id: string): Promise<Establishment | null> {
  if (!hasSupabase) return wait(db().establishments.find((e) => e.id === id) ?? null);
  return check(await sb().from("establishments").select("*").eq("id", id).maybeSingle());
}

export async function getOwnedEstablishment(ownerId: string): Promise<Establishment | null> {
  if (!hasSupabase) return wait(db().establishments.find((e) => e.owner_id === ownerId) ?? null);
  return check(
    await sb().from("establishments").select("*").eq("owner_id", ownerId).order("created_at").limit(1).maybeSingle(),
  );
}

export async function createEstablishment(ownerId: string, name: string, city: string): Promise<Establishment> {
  if (!hasSupabase) {
    const e: Establishment = { id: uid(), owner_id: ownerId, name, city, kind: "Restaurant" };
    db().establishments.push(e);
    save();
    return wait(e);
  }
  return check(await sb().from("establishments").insert({ owner_id: ownerId, name, city }).select().single());
}

export async function listEstablishments(): Promise<Establishment[]> {
  if (!hasSupabase) return wait(db().establishments);
  return check(await sb().from("establishments").select("*").order("created_at", { ascending: false }).limit(30));
}

/* ------------------------------------------------------------------ */
/* Employés                                                            */
/* ------------------------------------------------------------------ */
export async function getEmployee(id: string) {
  if (!hasSupabase) {
    const d = db();
    const employee = d.employees.find((e) => e.id === id) ?? null;
    const establishment = employee ? d.establishments.find((e) => e.id === employee.establishment_id) ?? null : null;
    const career = d.career.filter((c) => c.employee_id === id);
    return wait({ employee, establishment, career });
  }
  const employee: Employee | null = check(await sb().from("employees").select("*").eq("id", id).maybeSingle());
  if (!employee) return { employee: null, establishment: null, career: [] as CareerStep[] };
  const [establishment, career] = await Promise.all([
    getEstablishment(employee.establishment_id),
    sb()
      .from("career_steps")
      .select("*")
      .eq("employee_id", id)
      .order("start_year")
      .then((r) => check(r) as CareerStep[]),
  ]);
  return { employee, establishment, career };
}

export async function getEmployeeForProfile(profileId: string): Promise<Employee | null> {
  if (!hasSupabase) return wait(db().employees.find((e) => e.profile_id === profileId) ?? null);
  return check(await sb().from("employees").select("*").eq("profile_id", profileId).limit(1).maybeSingle());
}

export async function listTeam(establishmentId: string): Promise<Employee[]> {
  if (!hasSupabase) return wait(db().employees.filter((e) => e.establishment_id === establishmentId));
  return check(await sb().from("employees").select("*").eq("establishment_id", establishmentId).order("created_at"));
}

export async function addEmployee(
  establishmentId: string,
  input: { first_name: string; last_name: string; job_title: string },
): Promise<Employee> {
  if (!hasSupabase) {
    const e: Employee = {
      id: uid(),
      establishment_id: establishmentId,
      profile_id: null,
      first_name: input.first_name,
      last_name: input.last_name || null,
      job_title: input.job_title,
      photo_url: null,
      active: true,
      started_at: new Date().toISOString().slice(0, 10),
    };
    db().employees.push(e);
    save();
    return wait(e);
  }
  return check(
    await sb()
      .from("employees")
      .insert({ establishment_id: establishmentId, ...input, last_name: input.last_name || null })
      .select()
      .single(),
  );
}

export async function addCareerStep(step: Omit<CareerStep, "id">): Promise<CareerStep> {
  if (!hasSupabase) {
    const c = { ...step, id: uid() };
    db().career.push(c);
    save();
    return wait(c);
  }
  return check(await sb().from("career_steps").insert(step).select().single());
}

/* ------------------------------------------------------------------ */
/* Retours clients                                                     */
/* ------------------------------------------------------------------ */
/** Enregistre un merci et renvoie son identifiant (utile pour payer le pourboire ensuite). */
export async function submitFeedback(input: FeedbackInput): Promise<string> {
  const clean = {
    ...input,
    message: input.message.trim() || null,
    client_name: input.client_name.trim() || null,
  };
  if (!hasSupabase) {
    const emp = db().employees.find((e) => e.id === input.employee_id);
    if (!emp) throw new Error("Employé introuvable");
    const id = uid();
    db().feedbacks.unshift({
      ...clean,
      id,
      establishment_id: emp.establishment_id,
      tip_status: clean.tip_cents ? "pending" : "none",
      hidden: false,
      created_at: new Date().toISOString(),
    });
    save();
    await wait(null);
    return id;
  }
  // Pas de .select() : un client anonyme peut déposer un retour mais pas le relire. L'identifiant est créé ici.
  const id = crypto.randomUUID();
  check(await sb().from("feedbacks").insert({ ...clean, id, establishment_id: "00000000-0000-0000-0000-000000000000" }));
  return id;
}

/* Pourboires par carte : fonction "tips" hébergée chez Supabase (les clés secrètes restent là-bas). */
function tipsFn(init?: RequestInit) {
  return fetch(`${supabaseUrl}/functions/v1/tips`, {
    ...init,
    headers: { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
}

/** Paiement par carte (Stripe, mode test) disponible sur ce site ? */
export async function paymentsAvailable(): Promise<boolean> {
  if (!hasSupabase) return false;
  try {
    const r = await tipsFn();
    return r.ok && ((await r.json()) as { enabled: boolean }).enabled;
  } catch {
    return false;
  }
}

/** Ouvre la page de paiement Stripe pour ce pourboire. */
export async function startTipPayment(feedbackId: string): Promise<string> {
  const r = await tipsFn({ method: "POST", body: JSON.stringify({ action: "checkout", feedbackId, origin: location.origin }) });
  const j = (await r.json()) as { url?: string; error?: string };
  if (!r.ok || !j.url) throw new Error(j.error ?? "Paiement impossible pour le moment");
  return j.url;
}

export async function confirmTipPayment(sessionId: string): Promise<{ paid: boolean; amount: number | null }> {
  const r = await tipsFn({ method: "POST", body: JSON.stringify({ action: "confirm", sessionId }) });
  return r.json();
}

/** Retours visibles par l'employé lui-même ou son patron (protégé par RLS). */
export async function listFeedbacks(filter: { employeeId?: string; establishmentId?: string }): Promise<Feedback[]> {
  if (!hasSupabase) {
    return wait(
      db().feedbacks.filter(
        (f) =>
          (!filter.employeeId || f.employee_id === filter.employeeId) &&
          (!filter.establishmentId || f.establishment_id === filter.establishmentId),
      ),
    );
  }
  let q = sb().from("feedbacks").select("*").order("created_at", { ascending: false }).limit(500);
  if (filter.employeeId) q = q.eq("employee_id", filter.employeeId);
  if (filter.establishmentId) q = q.eq("establishment_id", filter.establishmentId);
  return check(await q);
}

/** Avis publics : seulement positifs (4-5 étoiles), avec message et accord du client. */
export async function listPublicReviews(employeeId: string): Promise<PublicReview[]> {
  if (!hasSupabase) {
    return wait(
      db()
        .feedbacks.filter(
          (f) => f.employee_id === employeeId && f.public_consent && f.rating >= 4 && !f.hidden && f.message,
        )
        .map(toPublic),
    );
  }
  return check(
    await sb()
      .from("public_reviews")
      .select("*")
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false })
      .limit(50),
  );
}

export async function setFeedbackHidden(id: string, hidden: boolean) {
  if (!hasSupabase) {
    const f = db().feedbacks.find((x) => x.id === id);
    if (f) f.hidden = hidden;
    save();
    return wait(null);
  }
  check(await sb().from("feedbacks").update({ hidden }).eq("id", id));
}

export async function report(target: { feedbackId?: string; postId?: string; commentId?: string }, reason: string) {
  if (!hasSupabase) {
    db().reports.push({ id: uid(), target: target.feedbackId ?? target.postId ?? target.commentId ?? "", reason });
    save();
    return wait(null);
  }
  const { data } = await sb().auth.getUser();
  check(
    await sb().from("reports").insert({
      reporter_id: data.user?.id ?? null,
      feedback_id: target.feedbackId ?? null,
      post_id: target.postId ?? null,
      comment_id: target.commentId ?? null,
      reason,
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Communauté                                                          */
/* ------------------------------------------------------------------ */
export type FeedTab = "pour-vous" | "equipe" | "abonnements";

export async function listPosts(tab: FeedTab, me: string | null): Promise<Post[]> {
  const myEstabs = me ? await myEstablishmentIds(me) : [];
  const follows = me ? await listFollows(me) : { establishments: [], profiles: [] };

  if (!hasSupabase) {
    const d = db();
    let posts = [...d.posts].sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (tab === "equipe") posts = posts.filter((p) => p.establishment_id && myEstabs.includes(p.establishment_id));
    if (tab === "abonnements")
      posts = posts.filter(
        (p) =>
          (p.establishment_id && follows.establishments.includes(p.establishment_id)) ||
          follows.profiles.includes(p.author_id),
      );
    return wait(
      posts.map((p): Post => {
        const author = d.users[p.author_id] ?? { id: p.author_id, display_name: "Membre", avatar_url: null, role: "membre" };
        const est = p.establishment_id ? d.establishments.find((e) => e.id === p.establishment_id) ?? null : null;
        const fb = p.feedback_id ? d.feedbacks.find((f) => f.id === p.feedback_id && f.public_consent && !f.hidden) : null;
        const emp = fb ? d.employees.find((e) => e.id === fb.employee_id) : null;
        const likes = d.likes.filter((l) => l.post_id === p.id);
        return {
          id: p.id,
          author: { id: author.id, display_name: author.display_name, avatar_url: author.avatar_url, role: author.role },
          establishment: est ? { id: est.id, name: est.name, city: est.city } : null,
          kind: p.kind,
          body: p.body,
          image_url: p.image_url,
          video_url: p.video_url ?? null,
          review: fb && emp ? { ...toPublic(fb), employee_name: emp.first_name } : null,
          created_at: p.created_at,
          likes: likes.length,
          liked: !!me && likes.some((l) => l.user_id === me),
          comments: d.comments.filter((c) => c.post_id === p.id).length,
        };
      }),
    );
  }

  let q = sb()
    .from("posts")
    .select(
      "id, kind, body, image_url, video_url, feedback_id, created_at, establishment_id, author_id, author:profiles(id, display_name, avatar_url, role), establishment:establishments(id, name, city), post_likes(user_id), post_comments(count)",
    )
    .order("created_at", { ascending: false })
    .limit(50);
  if (tab === "equipe") q = q.in("establishment_id", myEstabs.length ? myEstabs : ["00000000-0000-0000-0000-000000000000"]);
  if (tab === "abonnements") {
    const ors = [
      follows.establishments.length ? `establishment_id.in.(${follows.establishments.join(",")})` : null,
      follows.profiles.length ? `author_id.in.(${follows.profiles.join(",")})` : null,
    ].filter(Boolean);
    if (!ors.length) return [];
    q = q.or(ors.join(","));
  }
  type Row = {
    id: string;
    kind: PostKind;
    body: string | null;
    image_url: string | null;
    video_url: string | null;
    feedback_id: string | null;
    created_at: string;
    author: Post["author"];
    establishment: Post["establishment"];
    post_likes: { user_id: string }[];
    post_comments: { count: number }[];
  };
  const rows = check(await q) as unknown as Row[];
  const fbIds = rows.map((r) => r.feedback_id).filter(Boolean) as string[];
  const reviews: PublicReview[] = fbIds.length
    ? check(await sb().from("public_reviews").select("*").in("id", fbIds))
    : [];
  const empIds = [...new Set(reviews.map((r) => r.employee_id))];
  const emps: Pick<Employee, "id" | "first_name">[] = empIds.length
    ? check(await sb().from("employees").select("id, first_name").in("id", empIds))
    : [];
  return rows.map((r) => {
    const rv = reviews.find((x) => x.id === r.feedback_id);
    return {
      id: r.id,
      author: r.author,
      establishment: r.establishment,
      kind: r.kind,
      body: r.body,
      image_url: r.image_url,
      video_url: r.video_url,
      review: rv ? { ...rv, employee_name: emps.find((e) => e.id === rv.employee_id)?.first_name ?? "" } : null,
      created_at: r.created_at,
      likes: r.post_likes.length,
      liked: !!me && r.post_likes.some((l) => l.user_id === me),
      comments: r.post_comments[0]?.count ?? 0,
    };
  });
}

async function myEstablishmentIds(me: string): Promise<string[]> {
  if (!hasSupabase) {
    const d = db();
    return [
      ...d.establishments.filter((e) => e.owner_id === me).map((e) => e.id),
      ...d.employees.filter((e) => e.profile_id === me).map((e) => e.establishment_id),
    ];
  }
  const [own, work] = await Promise.all([
    sb().from("establishments").select("id").eq("owner_id", me),
    sb().from("employees").select("establishment_id").eq("profile_id", me),
  ]);
  return [
    ...((own.data ?? []) as { id: string }[]).map((e) => e.id),
    ...((work.data ?? []) as { establishment_id: string }[]).map((e) => e.establishment_id),
  ];
}

export async function uploadPhoto(me: string, file: File): Promise<string> {
  return uploadMedia(me, file);
}

/** Dépose une photo ou une vidéo et renvoie son adresse. */
export async function uploadMedia(me: string, file: File): Promise<string> {
  if (!hasSupabase) {
    // En démo, le fichier reste dans ce navigateur.
    const { saveLocalMedia } = await import("./media");
    return saveLocalMedia(file);
  }
  const ext = file.name.split(".").pop()?.toLowerCase() || (file.type.startsWith("video") ? "mp4" : "jpg");
  const path = `${me}/${Date.now()}.${ext}`;
  check(await sb().storage.from("photos").upload(path, file, { contentType: file.type, upsert: false }));
  return sb().storage.from("photos").getPublicUrl(path).data.publicUrl;
}

export async function createPost(
  me: string,
  input: {
    kind: PostKind;
    body: string;
    image_url: string | null;
    video_url?: string | null;
    establishment_id: string | null;
    feedback_id?: string | null;
  },
) {
  if (!hasSupabase) {
    if (!canPublish(db().users[me]?.role)) throw new Error("Seuls les professionnels et les établissements peuvent publier.");
    db().posts.unshift({
      id: uid(),
      author_id: me,
      establishment_id: input.establishment_id,
      kind: input.kind,
      body: input.body,
      image_url: input.image_url,
      video_url: input.video_url ?? null,
      feedback_id: input.feedback_id ?? null,
      created_at: new Date().toISOString(),
    });
    save();
    return wait(null);
  }
  check(await sb().from("posts").insert({ author_id: me, ...input }));
}

export async function toggleLike(me: string, postId: string, liked: boolean) {
  if (!hasSupabase) {
    const d = db();
    d.likes = d.likes.filter((l) => !(l.post_id === postId && l.user_id === me));
    if (liked) d.likes.push({ post_id: postId, user_id: me });
    save();
    return;
  }
  if (liked) check(await sb().from("post_likes").insert({ post_id: postId, user_id: me }));
  else check(await sb().from("post_likes").delete().eq("post_id", postId).eq("user_id", me));
}

export async function listComments(postId: string): Promise<Comment[]> {
  if (!hasSupabase) {
    const d = db();
    return wait(
      d.comments
        .filter((c) => c.post_id === postId)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((c) => {
          const u = d.users[c.author_id];
          return {
            id: c.id,
            post_id: c.post_id,
            body: c.body,
            created_at: c.created_at,
            author: { id: c.author_id, display_name: u?.display_name ?? "Membre", avatar_url: u?.avatar_url ?? null },
          };
        }),
    );
  }
  return check(
    await sb()
      .from("post_comments")
      .select("id, post_id, body, created_at, author:profiles(id, display_name, avatar_url)")
      .eq("post_id", postId)
      .order("created_at"),
  ) as unknown as Comment[];
}

export async function addComment(me: string, postId: string, body: string) {
  if (!hasSupabase) {
    db().comments.push({ id: uid(), post_id: postId, author_id: me, body, created_at: new Date().toISOString() });
    save();
    return wait(null);
  }
  check(await sb().from("post_comments").insert({ post_id: postId, author_id: me, body }));
}

export async function listFollows(me: string): Promise<{ establishments: string[]; profiles: string[] }> {
  if (!hasSupabase) {
    const f = db().follows.filter((x) => x.follower_id === me);
    return {
      establishments: f.map((x) => x.followed_establishment_id).filter(Boolean) as string[],
      profiles: f.map((x) => x.followed_profile_id).filter(Boolean) as string[],
    };
  }
  const rows = check(
    await sb().from("follows").select("followed_establishment_id, followed_profile_id").eq("follower_id", me),
  ) as { followed_establishment_id: string | null; followed_profile_id: string | null }[];
  return {
    establishments: rows.map((x) => x.followed_establishment_id).filter(Boolean) as string[],
    profiles: rows.map((x) => x.followed_profile_id).filter(Boolean) as string[],
  };
}

export async function setFollow(me: string, target: { establishment?: string; profile?: string }, on: boolean) {
  if (!hasSupabase) {
    const d = db();
    d.follows = d.follows.filter(
      (f) =>
        !(
          f.follower_id === me &&
          ((target.establishment && f.followed_establishment_id === target.establishment) ||
            (target.profile && f.followed_profile_id === target.profile))
        ),
    );
    if (on)
      d.follows.push({
        follower_id: me,
        followed_establishment_id: target.establishment ?? null,
        followed_profile_id: target.profile ?? null,
      });
    save();
    return;
  }
  if (on)
    check(
      await sb().from("follows").insert({
        follower_id: me,
        followed_establishment_id: target.establishment ?? null,
        followed_profile_id: target.profile ?? null,
      }),
    );
  else {
    let q = sb().from("follows").delete().eq("follower_id", me);
    q = target.establishment ? q.eq("followed_establishment_id", target.establishment) : q.eq("followed_profile_id", target.profile!);
    check(await q);
  }
}

/* ------------------------------------------------------------------ */
/* Relier un compte employé à sa fiche (code donné par le patron)      */
/* ------------------------------------------------------------------ */
export async function getInviteCode(employeeId: string): Promise<string | null> {
  if (!hasSupabase) return wait(employeeId.slice(0, 6).toUpperCase().padEnd(6, "X"));
  const row = check(
    await sb().from("employee_invites").select("code").eq("employee_id", employeeId).maybeSingle(),
  ) as { code: string } | null;
  return row?.code ?? null;
}

export async function claimEmployee(me: string, code: string): Promise<string> {
  if (!hasSupabase) {
    const d = db();
    const emp = d.employees.find((e) => e.id.slice(0, 6).toUpperCase().padEnd(6, "X") === code.trim().toUpperCase());
    if (!emp) throw new Error("Code inconnu");
    if (emp.profile_id) throw new Error("Cette fiche est déjà reliée à un compte");
    emp.profile_id = me;
    save();
    return wait(emp.id);
  }
  const { data, error } = await sb().rpc("claim_employee", { invite: code });
  if (error) throw new Error(error.message);
  return data as string;
}

/** Quelques membres d'équipe mis en avant (ligne de "stories" de la communauté). */
export async function listFeaturedEmployees(): Promise<(Employee & { establishment_name: string })[]> {
  if (!hasSupabase) {
    const d = db();
    return wait(
      d.employees
        .filter((e) => e.active)
        .map((e) => ({ ...e, establishment_name: d.establishments.find((x) => x.id === e.establishment_id)?.name ?? "" })),
    );
  }
  const rows = check(
    await sb().from("employees").select("*, establishment:establishments(name)").eq("active", true).order("created_at", { ascending: false }).limit(20),
  ) as (Employee & { establishment: { name: string } | null })[];
  return rows.map((r) => ({ ...r, establishment_name: r.establishment?.name ?? "" }));
}

/** Publications d'une personne (grille du profil). */
export async function listPostsByAuthor(authorId: string, me: string | null): Promise<Post[]> {
  const all = await listPosts("pour-vous", me);
  return all.filter((p) => p.author.id === authorId);
}

/* ------------------------------------------------------------------ */
/* Activité (le cœur en haut de la communauté)                          */
/* ------------------------------------------------------------------ */
export type Activity =
  | { kind: "merci"; id: string; at: string; who: string; employee: { id: string; first_name: string }; rating: number; tip_cents: number; message: string | null }
  | { kind: "like"; id: string; at: string; who: string; avatar: string | null; post_id: string }
  | { kind: "comment"; id: string; at: string; who: string; avatar: string | null; post_id: string; body: string };

export async function listActivity(me: Profile): Promise<Activity[]> {
  const out: Activity[] = [];

  // 1. Les mercis reçus (employé) ou reçus par l'équipe (patron)
  let feedbacks: Feedback[] = [];
  let employees: Pick<Employee, "id" | "first_name">[] = [];
  if (me.role === "restaurateur") {
    const est = await getOwnedEstablishment(me.id);
    if (est) {
      feedbacks = await listFeedbacks({ establishmentId: est.id });
      employees = await listTeam(est.id);
    }
  } else if (me.role === "professionnel") {
    const emp = await getEmployeeForProfile(me.id);
    if (emp) {
      feedbacks = await listFeedbacks({ employeeId: emp.id });
      employees = [emp];
    }
  }
  for (const f of feedbacks) {
    const e = employees.find((x) => x.id === f.employee_id);
    if (!e) continue;
    out.push({
      kind: "merci",
      id: `f-${f.id}`,
      at: f.created_at,
      who: f.client_name ?? "Un client",
      employee: { id: e.id, first_name: e.first_name },
      rating: f.rating,
      tip_cents: f.tip_cents,
      message: f.message,
    });
  }

  // 2. Les j'aime et commentaires sur mes publications
  if (!hasSupabase) {
    const d = db();
    const mine = d.posts.filter((p) => p.author_id === me.id).map((p) => p.id);
    for (const l of d.likes.filter((l) => mine.includes(l.post_id) && l.user_id !== me.id)) {
      const u = d.users[l.user_id];
      const post = d.posts.find((p) => p.id === l.post_id);
      out.push({ kind: "like", id: `l-${l.post_id}-${l.user_id}`, at: post?.created_at ?? new Date().toISOString(), who: u?.display_name ?? "Quelqu'un", avatar: u?.avatar_url ?? null, post_id: l.post_id });
    }
    for (const c of d.comments.filter((c) => mine.includes(c.post_id) && c.author_id !== me.id)) {
      const u = d.users[c.author_id];
      out.push({ kind: "comment", id: `c-${c.id}`, at: c.created_at, who: u?.display_name ?? "Quelqu'un", avatar: u?.avatar_url ?? null, post_id: c.post_id, body: c.body });
    }
  } else {
    const posts = (check(await sb().from("posts").select("id, created_at").eq("author_id", me.id).limit(100)) ?? []) as { id: string; created_at: string }[];
    const ids = posts.map((p) => p.id);
    if (ids.length) {
      type Who = { display_name: string; avatar_url: string | null } | null;
      const [likes, comments] = await Promise.all([
        sb().from("post_likes").select("post_id, user_id, created_at, user:profiles(display_name, avatar_url)").in("post_id", ids).neq("user_id", me.id).limit(100),
        sb().from("post_comments").select("id, post_id, body, created_at, author_id, author:profiles(display_name, avatar_url)").in("post_id", ids).neq("author_id", me.id).limit(100),
      ]);
      for (const l of (likes.data ?? []) as unknown as { post_id: string; user_id: string; created_at?: string; user: Who }[])
        out.push({ kind: "like", id: `l-${l.post_id}-${l.user_id}`, at: l.created_at ?? posts.find((p) => p.id === l.post_id)!.created_at, who: l.user?.display_name ?? "Quelqu'un", avatar: l.user?.avatar_url ?? null, post_id: l.post_id });
      for (const c of (comments.data ?? []) as unknown as { id: string; post_id: string; body: string; created_at: string; author: Who }[])
        out.push({ kind: "comment", id: `c-${c.id}`, at: c.created_at, who: c.author?.display_name ?? "Quelqu'un", avatar: c.author?.avatar_url ?? null, post_id: c.post_id, body: c.body });
    }
  }

  return out.sort((a, b) => b.at.localeCompare(a.at));
}

export async function deletePost(me: string, postId: string) {
  if (!hasSupabase) {
    const d = db();
    d.posts = d.posts.filter((p) => !(p.id === postId && p.author_id === me));
    save();
    return wait(null);
  }
  check(await sb().from("posts").delete().eq("id", postId).eq("author_id", me));
}

/* ------------------------------------------------------------------ */
/* Stories (24 h) : publiées par les pros de salle et les établissements */
/* ------------------------------------------------------------------ */
const DAY = 24 * 3600 * 1000;

export async function listStories(): Promise<Story[]> {
  if (!hasSupabase) {
    const d = db();
    const now = Date.now();
    return wait(
      d.stories
        // Les stories d'exemple restent "récentes" pour que la démo ne soit jamais vide.
        .map((s) => (/^s\d+$/.test(s.id) ? { ...s, created_at: new Date(now - ((now - new Date(s.created_at).getTime()) % (20 * 3600 * 1000))).toISOString() } : s))
        .filter((s) => now - new Date(s.created_at).getTime() < DAY)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((s): Story => {
          const a = d.users[s.author_id] ?? { id: s.author_id, display_name: "Membre", avatar_url: null, role: "membre" as const };
          const est = s.establishment_id ? d.establishments.find((e) => e.id === s.establishment_id) ?? null : null;
          return {
            id: s.id,
            author: { id: a.id, display_name: a.display_name, avatar_url: a.avatar_url, role: a.role },
            establishment: est ? { id: est.id, name: est.name, city: est.city } : null,
            media_type: s.media_type,
            media_url: s.media_url,
            body: s.body,
            bg: s.bg,
            created_at: s.created_at,
            expires_at: new Date(new Date(s.created_at).getTime() + DAY).toISOString(),
          };
        }),
    );
  }
  return check(
    await sb()
      .from("stories")
      .select(
        "id, media_type, media_url, body, bg, created_at, expires_at, author:profiles(id, display_name, avatar_url, role), establishment:establishments(id, name, city)",
      )
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: true })
      .limit(200),
  ) as unknown as Story[];
}

export async function createStory(
  me: string,
  input: { media_type: Story["media_type"]; media_url: string | null; body: string | null; bg: StoryBg; establishment_id: string | null },
) {
  if (!hasSupabase) {
    if (!canPublish(db().users[me]?.role)) throw new Error("Seuls les professionnels et les établissements peuvent publier une story.");
    db().stories.push({ id: uid(), author_id: me, created_at: new Date().toISOString(), ...input });
    save();
    return wait(null);
  }
  check(await sb().from("stories").insert({ author_id: me, ...input }));
}

export async function deleteStory(me: string, id: string) {
  if (!hasSupabase) {
    const d = db();
    d.stories = d.stories.filter((s) => !(s.id === id && s.author_id === me));
    save();
    return wait(null);
  }
  check(await sb().from("stories").delete().eq("id", id).eq("author_id", me));
}

/* ------------------------------------------------------------------ */
/* Recherche                                                           */
/* ------------------------------------------------------------------ */
export type SearchResults = {
  places: (Establishment & { team: number })[];
  people: (Employee & { establishment_name: string; city: string | null })[];
  posts: Post[];
};

const norm = (t: string | null | undefined) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export async function search(q: string, me: string | null): Promise<SearchResults> {
  const term = q.trim();
  if (!hasSupabase) {
    const d = db();
    const words = norm(term).split(/\s+/).filter(Boolean);
    const hit = (...fields: (string | null | undefined)[]) => {
      const hay = norm(fields.join(" "));
      return words.every((w) => hay.includes(w));
    };
    const places = d.establishments
      .filter((e) => !words.length || hit(e.name, e.city, e.kind))
      .map((e) => ({ ...e, team: d.employees.filter((x) => x.establishment_id === e.id && x.active).length }));
    const people = d.employees
      .filter((e) => e.active)
      .map((e) => {
        const est = d.establishments.find((x) => x.id === e.establishment_id);
        return { ...e, establishment_name: est?.name ?? "", city: est?.city ?? null };
      })
      .filter((e) => !words.length || hit(e.first_name, e.last_name, e.job_title, e.establishment_name, e.city));
    const posts = words.length ? (await listPosts("pour-vous", me)).filter((p) => hit(p.body, p.author.display_name, p.establishment?.name)) : [];
    return wait({ places, people, posts });
  }
  const like = `%${term.replace(/[%_,()]/g, " ")}%`;
  const [places, people, posts] = await Promise.all([
    sb()
      .from("establishments")
      .select("*, employees(count)")
      .or(term ? `name.ilike.${like},city.ilike.${like},kind.ilike.${like}` : "id.not.is.null")
      .limit(30),
    sb()
      .from("employees")
      .select("*, establishment:establishments(name, city)")
      .eq("active", true)
      .or(term ? `first_name.ilike.${like},last_name.ilike.${like},job_title.ilike.${like}` : "id.not.is.null")
      .limit(30),
    term ? listPosts("pour-vous", me) : Promise.resolve([] as Post[]),
  ]);
  type P = Establishment & { employees: { count: number }[] };
  type E = Employee & { establishment: { name: string; city: string | null } | null };
  return {
    places: ((places.data ?? []) as P[]).map(({ employees, ...e }) => ({ ...e, team: employees?.[0]?.count ?? 0 })),
    people: ((people.data ?? []) as E[]).map(({ establishment, ...e }) => ({
      ...e,
      establishment_name: establishment?.name ?? "",
      city: establishment?.city ?? null,
    })),
    posts: (posts as Post[]).filter((p) => norm(p.body).includes(norm(term))),
  };
}

/** Page d'un établissement : son équipe, ses avis publics, ses publications. */
export async function getPlace(id: string, me: string | null) {
  const place = await getEstablishment(id);
  if (!place) return null;
  const team = (await listTeam(id)).filter((e) => e.active);
  const reviews = (await Promise.all(team.map((e) => listPublicReviews(e.id)))).flat().sort((a, b) => b.created_at.localeCompare(a.created_at));
  const posts = (await listPosts("pour-vous", me)).filter((p) => p.establishment?.id === id);
  return { place, team, reviews, posts };
}

/* ------------------------------------------------------------------ */
/* Virements des pourboires (Stripe Connect, mode test)                 */
/* ------------------------------------------------------------------ */
export type PayoutStatus = { connected: boolean; payouts_enabled: boolean };

async function connectFn<T>(action: string): Promise<T> {
  const { data, error } = await sb().functions.invoke("connect", { body: { action, origin: location.origin } });
  if (error) {
    let msg = "Service de virement indisponible pour le moment";
    try {
      msg = ((await (error as { context?: Response }).context?.json()) as { error?: string })?.error ?? msg;
    } catch {}
    throw new Error(msg);
  }
  return data as T;
}
export const payoutStatus = () => connectFn<PayoutStatus>("status");
export const payoutOnboardingUrl = async () => (await connectFn<{ url: string }>("onboard")).url;
export const payoutDashboardUrl = async () => (await connectFn<{ url: string }>("dashboard")).url;
