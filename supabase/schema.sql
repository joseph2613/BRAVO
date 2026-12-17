-- =====================================================================
-- Hapicy : schéma de la base Supabase
-- À coller dans Supabase > SQL Editor > "New query", puis "Run".
-- Row Level Security (RLS) est activée sur TOUTES les tables :
-- chaque ligne n'est visible / modifiable que par les bonnes personnes.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Types ----------
do $$ begin
  create type public.user_role as enum ('membre', 'professionnel', 'restaurateur');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.post_kind as enum ('photo', 'video', 'actu', 'avis');
exception when duplicate_object then null; end $$;

-- ---------- Profils (1 par compte) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'membre',
  display_name text not null default '',
  avatar_url text,
  bio text,
  created_at timestamptz not null default now()
);

-- ---------- Établissements ----------
create table if not exists public.establishments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  city text,
  kind text default 'Restaurant',
  cover_url text,
  created_at timestamptz not null default now()
);

-- ---------- Employés (les personnes qui portent un QR code) ----------
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null, -- relié quand l'employé crée son compte
  first_name text not null,
  last_name text,
  job_title text not null default 'Serveur·se',
  photo_url text,
  active boolean not null default true,
  started_at date default current_date,
  created_at timestamptz not null default now()
);

-- ---------- Codes d'invitation (pour qu'un employé relie son compte à sa fiche) ----------
-- Table séparée : la fiche employé est publique, le code ne doit pas l'être.
create table if not exists public.employee_invites (
  employee_id uuid primary key references public.employees(id) on delete cascade,
  code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create or replace function public.employee_create_invite()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into employee_invites (employee_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists employee_after_insert on public.employees;
create trigger employee_after_insert after insert on public.employees
  for each row execute function public.employee_create_invite();

-- L'employé connecté saisit son code : sa fiche est reliée à son compte.
create or replace function public.claim_employee(invite text)
returns uuid language plpgsql security definer set search_path = public as $$
declare emp uuid;
begin
  if auth.uid() is null then raise exception 'Connectez-vous d''abord'; end if;
  select employee_id into emp from employee_invites where code = upper(trim(invite));
  if emp is null then raise exception 'Code inconnu'; end if;
  update employees set profile_id = auth.uid() where id = emp and profile_id is null;
  if not found then raise exception 'Cette fiche est déjà reliée à un compte'; end if;
  delete from employee_invites where employee_id = emp;
  return emp;
end $$;
grant execute on function public.claim_employee(text) to authenticated;

-- ---------- Parcours (expériences passées) ----------
create table if not exists public.career_steps (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  place text not null,
  job_title text not null,
  start_year int,
  end_year int,
  created_at timestamptz not null default now()
);

-- ---------- Retours clients (le cœur de Hapicy) ----------
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  establishment_id uuid not null references public.establishments(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  qualities text[] not null default '{}'
    check (qualities <@ array['accueil','sourire','conseil','rapidite','professionnalisme']),
  message text check (char_length(message) <= 500),
  client_name text check (char_length(client_name) <= 40),
  tip_cents int not null default 0 check (tip_cents between 0 and 50000),
  tip_status text not null default 'none' check (tip_status in ('none','pending','paid','failed')),
  public_consent boolean not null default false, -- le client accepte que son avis soit publié
  hidden boolean not null default false,          -- masqué après signalement
  created_at timestamptz not null default now()
);

-- ---------- Signalements de commentaires ----------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  feedback_id uuid references public.feedbacks(id) on delete cascade,
  comment_id uuid,
  post_id uuid,
  reason text not null check (char_length(reason) <= 300),
  created_at timestamptz not null default now()
);

-- ---------- Communauté ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  establishment_id uuid references public.establishments(id) on delete set null,
  kind public.post_kind not null default 'actu',
  body text check (char_length(body) <= 2000),
  image_url text,
  video_url text,
  feedback_id uuid references public.feedbacks(id) on delete set null,
  created_at timestamptz not null default now()
);
-- Mises à jour d'une base déjà créée
alter type public.post_kind add value if not exists 'video';
alter table public.posts add column if not exists video_url text;

-- Stories : visibles 24 h, publiées par les pros de salle et les établissements
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  establishment_id uuid references public.establishments(id) on delete set null,
  media_type text not null check (media_type in ('image', 'video', 'text')),
  media_url text,
  body text check (char_length(body) <= 300),
  bg text not null default 'jaune' check (bg in ('jaune', 'noir', 'blanc')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  check (media_type = 'text' and body is not null or media_type <> 'text' and media_url is not null)
);
create index if not exists stories_expires_idx on public.stories (expires_at);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_profile_id uuid references public.profiles(id) on delete cascade,
  followed_establishment_id uuid references public.establishments(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(followed_profile_id, followed_establishment_id) = 1),
  unique (follower_id, followed_profile_id),
  unique (follower_id, followed_establishment_id)
);

create index if not exists feedbacks_employee_idx on public.feedbacks(employee_id, created_at desc);
create index if not exists feedbacks_estab_idx on public.feedbacks(establishment_id, created_at desc);
create index if not exists posts_created_idx on public.posts(created_at desc);
create index if not exists employees_estab_idx on public.employees(establishment_id);

-- ---------- Fonctions d'aide pour les règles de sécurité ----------
create or replace function public.owns_establishment(e uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from establishments where id = e and owner_id = auth.uid());
$$;

create or replace function public.is_employee(emp uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from employees where id = emp and profile_id = auth.uid());
$$;

create or replace function public.my_establishments()
returns setof uuid language sql stable security definer set search_path = public as $$
  select id from establishments where owner_id = auth.uid()
  union
  select establishment_id from employees where profile_id = auth.uid();
$$;

-- Crée automatiquement le profil à l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, role, display_name)
  values (
    new.id,
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'membre'),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Remplit establishment_id d'un retour à partir de l'employé (le client ne peut pas tricher)
create or replace function public.feedback_fill_establishment()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select establishment_id into new.establishment_id from employees where id = new.employee_id and active;
  if new.establishment_id is null then raise exception 'Employé introuvable'; end if;
  new.tip_status := case when new.tip_cents > 0 then 'pending' else 'none' end;
  new.hidden := false;
  return new;
end $$;

drop trigger if exists feedback_before_insert on public.feedbacks;
create trigger feedback_before_insert before insert on public.feedbacks
  for each row execute function public.feedback_fill_establishment();

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles       enable row level security;
alter table public.establishments enable row level security;
alter table public.employees      enable row level security;
alter table public.career_steps   enable row level security;
alter table public.employee_invites enable row level security;
alter table public.feedbacks      enable row level security;
alter table public.reports        enable row level security;
alter table public.posts          enable row level security;
alter table public.post_likes     enable row level security;
alter table public.post_comments  enable row level security;
alter table public.follows        enable row level security;

-- Profils : visibles par tous (réseau social), modifiables par soi seulement
drop policy if exists "profils lisibles" on public.profiles;
create policy "profils lisibles" on public.profiles for select using (true);
drop policy if exists "profil modifiable par soi" on public.profiles;
create policy "profil modifiable par soi" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Un utilisateur ne peut pas changer son propre rôle (ex. membre -> professionnel pour publier).
create or replace function public.lock_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'Le rôle ne peut pas être modifié depuis l''application';
  end if;
  return new;
end $$;
drop trigger if exists lock_profile_role on public.profiles;
create trigger lock_profile_role before update on public.profiles
  for each row execute function public.lock_profile_role();

-- Établissements : visibles par tous, gérés par le patron
drop policy if exists "etab lisibles" on public.establishments;
create policy "etab lisibles" on public.establishments for select using (true);
drop policy if exists "etab cree par patron" on public.establishments;
create policy "etab cree par patron" on public.establishments for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "etab modifie par patron" on public.establishments;
create policy "etab modifie par patron" on public.establishments for update using (owner_id = auth.uid());

-- Employés : la fiche publique (prénom, fonction, photo) est lisible par tous
-- pour que la page du QR code fonctionne sans inscription.
drop policy if exists "employes lisibles" on public.employees;
create policy "employes lisibles" on public.employees for select using (true);
drop policy if exists "employes ajoutes par patron" on public.employees;
create policy "employes ajoutes par patron" on public.employees for insert to authenticated with check (public.owns_establishment(establishment_id));
drop policy if exists "employes modifies par patron ou soi" on public.employees;
create policy "employes modifies par patron ou soi" on public.employees for update
  using (public.owns_establishment(establishment_id) or profile_id = auth.uid());

-- Codes d'invitation : visibles uniquement par le patron de l'établissement
drop policy if exists "invitations lues par patron" on public.employee_invites;
create policy "invitations lues par patron" on public.employee_invites for select to authenticated
  using (exists (select 1 from employees e where e.id = employee_id and public.owns_establishment(e.establishment_id)));

-- Parcours : public, modifiable par l'employé ou son patron
drop policy if exists "parcours lisible" on public.career_steps;
create policy "parcours lisible" on public.career_steps for select using (true);
drop policy if exists "parcours gere" on public.career_steps;
create policy "parcours gere" on public.career_steps for all to authenticated
  using (public.is_employee(employee_id) or exists (select 1 from employees e where e.id = employee_id and public.owns_establishment(e.establishment_id)))
  with check (public.is_employee(employee_id) or exists (select 1 from employees e where e.id = employee_id and public.owns_establishment(e.establishment_id)));

-- Retours clients
--  * n'importe qui (même sans compte) peut en laisser un
--  * l'employé voit les siens, le patron voit ceux de son établissement
--  * le public ne lit QUE la vue public_reviews (positifs + accord du client)
drop policy if exists "retour depose par tous" on public.feedbacks;
create policy "retour depose par tous" on public.feedbacks for insert to anon, authenticated with check (true);
drop policy if exists "retour lu par employe ou patron" on public.feedbacks;
create policy "retour lu par employe ou patron" on public.feedbacks for select to authenticated
  using (public.is_employee(employee_id) or public.owns_establishment(establishment_id));
drop policy if exists "retour masque par patron" on public.feedbacks;
create policy "retour masque par patron" on public.feedbacks for update to authenticated
  using (public.owns_establishment(establishment_id));

create or replace view public.public_reviews as
  select f.id, f.employee_id, f.establishment_id, f.rating, f.qualities, f.message, f.client_name, f.created_at
  from public.feedbacks f
  where f.public_consent and f.rating >= 4 and not f.hidden and f.message is not null;
grant select on public.public_reviews to anon, authenticated;

-- Signalements : tout le monde peut signaler, seuls les admins (service role) lisent
drop policy if exists "signalement par tous" on public.reports;
create policy "signalement par tous" on public.reports for insert to anon, authenticated with check (true);

-- Communauté : lecture ouverte, écriture par les membres connectés
drop policy if exists "posts lisibles" on public.posts;
create policy "posts lisibles" on public.posts for select using (true);
drop policy if exists "post cree par auteur" on public.posts;
-- Seuls les professionnels de salle et les établissements publient (les membres aiment, commentent, suivent).
create policy "post cree par auteur" on public.posts for insert to authenticated
  with check (
    author_id = auth.uid()
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('professionnel', 'restaurateur'))
    and (establishment_id is null or establishment_id in (select public.my_establishments()))
  );
alter table public.stories enable row level security;
drop policy if exists "stories visibles 24h" on public.stories;
create policy "stories visibles 24h" on public.stories for select using (expires_at > now());
drop policy if exists "story creee par pro ou etablissement" on public.stories;
create policy "story creee par pro ou etablissement" on public.stories for insert to authenticated
  with check (
    author_id = auth.uid()
    and expires_at <= now() + interval '24 hours 1 minute'
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role in ('professionnel', 'restaurateur'))
    and (establishment_id is null or establishment_id in (select public.my_establishments()))
  );
drop policy if exists "story supprimee par auteur" on public.stories;
create policy "story supprimee par auteur" on public.stories for delete using (author_id = auth.uid());

drop policy if exists "post supprime par auteur" on public.posts;
create policy "post supprime par auteur" on public.posts for delete using (author_id = auth.uid());

drop policy if exists "likes lisibles" on public.post_likes;
create policy "likes lisibles" on public.post_likes for select using (true);
drop policy if exists "like par soi" on public.post_likes;
create policy "like par soi" on public.post_likes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "unlike par soi" on public.post_likes;
create policy "unlike par soi" on public.post_likes for delete using (user_id = auth.uid());

drop policy if exists "commentaires lisibles" on public.post_comments;
create policy "commentaires lisibles" on public.post_comments for select using (true);
drop policy if exists "commentaire par soi" on public.post_comments;
create policy "commentaire par soi" on public.post_comments for insert to authenticated with check (author_id = auth.uid());
drop policy if exists "commentaire supprime par soi" on public.post_comments;
create policy "commentaire supprime par soi" on public.post_comments for delete using (author_id = auth.uid());

drop policy if exists "abonnements lisibles" on public.follows;
create policy "abonnements lisibles" on public.follows for select using (true);
drop policy if exists "suivre par soi" on public.follows;
create policy "suivre par soi" on public.follows for insert to authenticated with check (follower_id = auth.uid());
drop policy if exists "ne plus suivre par soi" on public.follows;
create policy "ne plus suivre par soi" on public.follows for delete using (follower_id = auth.uid());

-- =====================================================================
-- Stockage des photos (Supabase Storage)
-- Chaque personne dépose ses photos dans un dossier à son nom : photos/<son id>/...
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos lisibles" on storage.objects;
create policy "photos lisibles" on storage.objects for select using (bucket_id = 'photos');
drop policy if exists "photos deposees dans son dossier" on storage.objects;
create policy "photos deposees dans son dossier" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "photos supprimees par soi" on storage.objects;
create policy "photos supprimees par soi" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
-- Stripe Connect : compte de virement de chaque salarié.
-- Table séparée : seuls les fonctions serveur (service_role) écrivent ; personne ne peut détourner le compte d'un salarié.
create table if not exists public.employee_payouts (
  employee_id uuid primary key references public.employees(id) on delete cascade,
  stripe_account_id text not null unique,
  payouts_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.employee_payouts enable row level security;
drop policy if exists "virements lus par le salarie ou son patron" on public.employee_payouts;
create policy "virements lus par le salarie ou son patron" on public.employee_payouts for select to authenticated
  using (
    exists (
      select 1 from public.employees e
      where e.id = employee_id and (e.profile_id = auth.uid() or public.owns_establishment(e.establishment_id))
    )
  );
-- Aucune politique insert/update/delete : seules les fonctions serveur (service_role) modifient cette table.
