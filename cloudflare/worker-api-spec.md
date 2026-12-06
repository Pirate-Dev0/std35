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

Changer l'état d'un site à la main (en attendant un panneau admin), dans le tableau de bord Cloudflare > D1 > std35-db > Console :

```sql
UPDATE clients SET site_status = 'preview_ready', preview_url = 'https://apercu-xxx.std35.com' WHERE business_name = 'Nom du commerce';
-- états : content_pending → building → preview_ready → live
```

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

Chaque route `/api/dashboard/*` vérifie la session et ne lit que les données du compte connecté.

## Variables et secrets

| Nom | Où | Rôle |
| --- | --- | --- |
| `BETTER_AUTH_URL` | `vars` de `wrangler.jsonc` | Adresse publique du site (à changer quand le domaine sera branché) |
| `BETTER_AUTH_SECRET` | secret | Signe les sessions. **Obligatoire** |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | secrets | Connexion Google. Absents : bouton Google masqué |
| `RESEND_API_KEY`, `EMAIL_FROM` | secrets | Envoi des emails. Absents : le lien est écrit dans les logs du Worker |

En production : `npx wrangler secret put NOM`. En local : fichier `.dev.vars` (modèle : `.dev.vars.example`).

Google Cloud Console > Identifiants > ID client OAuth (application Web), URI de redirection autorisés :
- `https://std35.pirate-dev.workers.dev/api/auth/callback/google`
- `http://localhost:3035/api/auth/callback/google` (local)

## Activer les photos (R2)

1. Tableau de bord Cloudflare > R2 > activer (gratuit jusqu'à 10 Go, carte bancaire demandée).
2. `npx wrangler r2 bucket create std35-media`
3. Décommenter le bloc `r2_buckets` dans `wrangler.jsonc`, puis redéployer.
