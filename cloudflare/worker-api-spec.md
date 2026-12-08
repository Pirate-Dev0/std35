# Architecture Cloudflare — Espace Client STD35

Tout tourne sur **un seul Worker Cloudflare, `std35`**, construit avec l'adaptateur **OpenNext** : la landing, l'espace client (`/dashboard`) et les routes API (`/api/...`).

| Brique | Rôle |
| --- | --- |
| **OpenNext** (`@opennextjs/cloudflare`) | Fait tourner Next.js (pages serveur + routes API) sur Cloudflare Workers |
| **Better Auth** | Comptes : email + mot de passe, connexion Google, sessions par cookie, mot de passe oublié, vérification d'email |
| **D1** (`std35-db`, binding `DB`) | Comptes, sessions, fiches commerce, contenu des sites, demandes, factures, activité |
| **R2** (`std35-media`, binding `MEDIA`) | Photos, logos et cartes PDF des clients — **à activer** (voir plus bas) |
| **Resend** | Emails de vérification et de mot de passe oublié — **à brancher** quand le domaine sera acheté |

## Parcours d'un client

1. `/dashboard/inscription` : Google, ou prénom + email + mot de passe.
2. `/dashboard/bienvenue` : nom du commerce, type, ville, téléphone → crée la ligne `clients` + `site_contents`.
3. `/dashboard` : l'espace client. Sans session → `/dashboard/connexion`. Sans fiche commerce → `/dashboard/bienvenue`.

Mot de passe oublié : `/dashboard/mot-de-passe-oublie` → email → `/dashboard/nouveau-mot-de-passe?token=…`.

## Base de données

Le schéma est dans `cloudflare/migrations/` (migrations Wrangler) :

```bash
npm run db:migrate:local    # base locale (npm run dev / npm run preview)
npm run db:migrate:remote   # base de production std35-db
```

Pour ajouter une colonne ou une table : créer `cloudflare/migrations/0002_xxx.sql`, puis lancer les deux commandes.

## Écran admin (`/admin`)

Réservé aux emails du secret `ADMIN_EMAILS` (séparés par des virgules), **avec une adresse confirmée** : connexion Google, ou lien de confirmation reçu par email. Sans cette condition, n'importe qui pourrait créer un compte avec l'adresse de l'admin. Pour tout autre compte, `/admin` répond 404.

- **Liste des clients** : filtres par état, demandes à traiter en premier, inscriptions non terminées (compte créé sans fiche commerce) à relancer.
- **Fiche client** : changer l'étape du site (contenu attendu → en création → aperçu prêt → en ligne, ou suspendu), l'adresse de l'aperçu, le nom de domaine, HTTPS, les retouches d'aperçu ; les infos d'abonnement en attendant Stripe ; traiter les demandes (prendre en charge, marquer comme fait avec une note pour le client) ; voir le contenu envoyé, les fichiers et l'activité.
- Passer à « Aperçu prêt » ou « En ligne » ajoute une ligne dans l'activité du client et lui envoie un email.

Un admin connecté sans fiche commerce est envoyé sur `/admin` au lieu de la page Bienvenue.

## Routes API

| Méthode | Route | Rôle |
| --- | --- | --- |
| `GET` `POST` | `/api/auth/*` | Better Auth (inscription, connexion, Google, déconnexion, mot de passe, suppression du compte) |
| `POST` | `/api/onboarding` | Crée la fiche commerce du compte connecté |
| `GET` | `/api/dashboard` | État complet du client (`client`, `content`, `media`, `modifications`, `invoices`, `activity`) |
| `PUT` | `/api/dashboard/content` | Enregistre le contenu du site (`submit: true` = transmis à STD35) |
| `POST` | `/api/dashboard/modifications` | Crée une demande ; quota de 3 par jour (heure de Paris) vérifié côté serveur |
| `POST` | `/api/dashboard/site/validate` | Valide l'aperçu (seulement à l'état `preview_ready`) |
| `POST` | `/api/dashboard/media` | Envoie un fichier dans R2 (10 Mo max, images ou PDF) |
| `GET` `DELETE` | `/api/dashboard/media/[id]` | Lit ou supprime un fichier (réservé au compte propriétaire) |
| `PATCH` | `/api/admin/clients/[id]` | Admin : étape du site, aperçu, domaine, HTTPS, abonnement |
| `PATCH` | `/api/admin/modifications/[id]` | Admin : état d'une demande (`pending`, `in_progress`, `done`) et note pour le client |
| `GET` | `/api/admin/media/[id]` | Admin : ouvre un fichier envoyé par un client |

Chaque route `/api/dashboard/*` vérifie la session et ne lit que les données du compte connecté.

## Variables et secrets

| Nom | Où | Rôle |
| --- | --- | --- |
| `BETTER_AUTH_URL` | `vars` de `wrangler.jsonc` | Adresse publique du site (à changer quand le domaine sera branché) |
| `BETTER_AUTH_SECRET` | secret | Signe les sessions. **Obligatoire** |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | secrets | Connexion Google. Absents : bouton Google masqué |
| `RESEND_API_KEY`, `EMAIL_FROM` | secrets | Envoi des emails. Absents : le lien est écrit dans les logs du Worker |
| `ADMIN_EMAILS` | secret | Emails ayant accès à `/admin` (secret car le dépôt est public) |

En production : `npx wrangler secret put NOM`. En local : fichier `.dev.vars` (modèle : `.dev.vars.example`).

Google Cloud Console > Identifiants > ID client OAuth (application Web), URI de redirection autorisés :
- `https://std35.com/api/auth/callback/google`
- `https://std35.pirate-dev.workers.dev/api/auth/callback/google` (ancienne adresse)
- `http://localhost:3035/api/auth/callback/google` (local)

## Activer les photos (R2)

1. Tableau de bord Cloudflare > R2 > activer (gratuit jusqu'à 10 Go, carte bancaire demandée).
2. `npx wrangler r2 bucket create std35-media`
3. Décommenter le bloc `r2_buckets` dans `wrangler.jsonc`, puis redéployer.
