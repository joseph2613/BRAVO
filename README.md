# Hapicy · le pourboire qui fait plaisir

Application où les clients remercient, notent et laissent un pourboire aux professionnels de salle en scannant un QR code.

Next.js (App Router) · TypeScript · Tailwind · Supabase (base, connexion, photos) avec RLS sur toutes les tables · Stripe Connect plus tard.

## Les pages

| Adresse | Pour qui | Ce qu'on y fait |
| --- | --- | --- |
| `/` | tout le monde | Accueil et choix de l'espace (communauté, je travaille en salle, je gère un établissement) |
| `/merci/[id]` | client qui scanne le QR | Note 1 à 5 étoiles, qualités, message, pourboire 5/10/20 €/autre. Sans inscription |
| `/profil/[id]` | employé, son patron, public | Photo, fonction, note, expériences, % recommandations, qualités, pourboires (employé seul), parcours, avis |
| `/moi` | employé | Envoie vers son profil, ou demande le code d'invitation donné par le patron |
| `/dashboard` | patron | Pourboires du mois, interactions, note moyenne, équipe, qualités, avis, ajout d'un salarié + QR code téléchargeable |
| `/communaute` | tout le monde | Réseau social : photos, actus, avis clients (avec accord), j'aime, commentaires, suivre. Onglets Pour vous / Mon équipe / Mes abonnements |
| `/inscription`, `/connexion`, `/compte` | | Comptes |
| `/conditions` | | Règles (pas de classement public, avis publics avec accord, signalement, notes jamais seul critère) |

## Lancer sur son ordinateur

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:3000.

Sans clés Supabase, l'application tourne en **mode démo** : données d'exemple gardées dans le navigateur. Allez dans « Se connecter » pour entrer comme Membre, Professionnel·le de salle ou Établissement.

## Brancher Supabase

1. Créer un projet sur supabase.com.
2. SQL Editor : coller `supabase/schema.sql`, cliquer Run.
3. Copier `.env.example` en `.env.local` et remplir `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Project Settings > API).
4. Relancer `npm run dev`, créer un compte « Je gère un établissement ».
5. Facultatif : coller `supabase/seed.sql` dans le SQL Editor pour avoir une équipe et des avis d'exemple.

En production (Vercel), les deux mêmes variables vont dans Settings > Environment Variables, puis il faut redéployer : elles sont lues au moment de la construction du site. Dans Supabase, Authentication > URL Configuration > Site URL doit être l'adresse du site (sinon les liens de confirmation d'e-mail renvoient vers localhost).

Aucune clé secrète n'est dans le code : tout passe par `.env.local` (ignoré par git).

## Ce qui reste à câbler

- **Paiement des pourboires (Stripe Connect, phase 5)** : aujourd'hui le montant est enregistré avec le statut `pending`, rien n'est débité.
- **Photos de profil** : le champ existe (`photo_url`, `avatar_url`), l'écran pour les changer reste à faire.
- **Modération des signalements** : ils sont enregistrés dans la table `reports`, l'écran d'administration reste à faire.
- **Déploiement Vercel** : fait (https://bravo-pz2o.vercel.app, déploiement automatique depuis `main`).
