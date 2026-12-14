-- =====================================================================
-- Hapicy : données d'exemple
-- 1) Créez d'abord un compte "Je gère un établissement" dans l'application.
-- 2) Puis collez ce fichier dans Supabase > SQL Editor et cliquez "Run".
-- Il remplit votre établissement avec une équipe, des retours clients et des publications.
-- =====================================================================
do $$
declare
  owner uuid;
  estab uuid;
  e1 uuid; e2 uuid; e3 uuid; e4 uuid;
begin
  select id into owner from profiles where role = 'restaurateur' order by created_at limit 1;
  if owner is null then raise exception 'Créez d''abord un compte établissement dans l''application'; end if;

  insert into establishments (owner_id, name, city, kind)
  values (owner, 'Maison Lumière', 'Toulouse', 'Bistrot') returning id into estab;

  insert into employees (establishment_id, first_name, last_name, job_title, started_at) values
    (estab, 'Sofia', 'Martin', 'Cheffe de rang', '2023-03-01') returning id into e1;
  insert into employees (establishment_id, first_name, last_name, job_title, started_at) values
    (estab, 'Karim', 'Benali', 'Barman', '2024-01-15') returning id into e2;
  insert into employees (establishment_id, first_name, last_name, job_title, started_at) values
    (estab, 'Léa', 'Dubois', 'Serveuse', '2024-06-01') returning id into e3;
  insert into employees (establishment_id, first_name, last_name, job_title, started_at) values
    (estab, 'Tom', 'Garcia', 'Commis de salle', '2025-02-10') returning id into e4;

  insert into career_steps (employee_id, place, job_title, start_year, end_year) values
    (e1, 'Le Comptoir des Carmes', 'Serveuse', 2019, 2021),
    (e1, 'Brasserie Le Capitole', 'Cheffe de rang', 2021, 2023),
    (e2, 'Bar Saint-Pierre', 'Barman', 2020, 2023);

  insert into feedbacks (employee_id, establishment_id, rating, qualities, message, client_name, tip_cents, public_consent, created_at) values
    (e1, estab, 5, '{accueil,sourire,conseil}', 'Sofia nous a conseillé un vin parfait, on reviendra pour elle !', 'Camille', 1000, true, now() - interval '1 day'),
    (e1, estab, 5, '{professionnalisme,rapidite}', 'Service impeccable malgré le monde.', 'Hugo', 500, true, now() - interval '3 days'),
    (e1, estab, 4, '{sourire}', null, null, 0, false, now() - interval '6 days'),
    (e2, estab, 5, '{conseil,accueil}', 'Le meilleur spritz de Toulouse, et toujours le mot pour rire.', 'Inès', 500, true, now() - interval '2 days'),
    (e2, estab, 4, '{rapidite}', null, null, 0, false, now() - interval '8 days'),
    (e3, estab, 5, '{sourire,accueil}', 'Léa a rendu l''anniversaire de ma mère inoubliable.', 'Paul', 2000, true, now() - interval '4 days'),
    (e4, estab, 4, '{rapidite,professionnalisme}', null, null, 500, false, now() - interval '5 days');

  insert into posts (author_id, establishment_id, kind, body, created_at) values
    (owner, estab, 'actu', 'Nouvelle carte d''hiver ce soir : velouté de potimarron et magret aux figues. Toute l''équipe vous attend !', now() - interval '5 hours'),
    (owner, estab, 'photo', 'Le service du samedi soir, 120 couverts et que des sourires. Bravo l''équipe.', now() - interval '1 day');
end $$;
