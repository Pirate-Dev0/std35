# Architecture Cloudflare — Espace Client STD35

Tout tourne sur **un seul Worker Cloudflare, `std35`**, construit avec l'adaptateur **OpenNext** : la landing, l'espace client (`/dashboard`) et les routes API (`/api/...`).

| Brique | Rôle |
| --- | --- |
| **OpenNext** (`@opennextjs/cloudflare`) | Fait tourner Next.js (pages serveur + routes API) sur Cloudflare Workers |
| **Better Auth** | Comptes : email + mot de passe, connexion Google, sessions par cookie, mot de passe oublié, vérification d'email |
| **D1** (`std35-db`, binding `DB`) | Comptes, sessions, fiches commerce, contenu des sites, demandes, factures, activité |
| **R2** (`std35-media`, binding `MEDIA`) | Photos, logos et cartes PDF des clients — activé le 8 déc. 2026 (Europe de l'Ouest) |
| **Resend** | Emails de vérification et de mot de passe oublié — **à brancher** quand le domaine sera acheté |
| **Stripe** | Abonnement mensuel (Checkout), portail client (moyen de paiement, factures), webhooks → D1 |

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
| `POST` | `/api/dashboard/site/validate` | Valide l'aperçu (seulement à l'état `preview_ready`). Stripe configuré et pas d'abonnement : renvoie `checkoutUrl` (page de paiement) au lieu de mettre en ligne |
| `GET` | `/api/dashboard/billing/retour` | Retour de Stripe Checkout : enregistre le paiement, met en ligne, renvoie sur `/dashboard?paiement=ok` |
| `POST` | `/api/dashboard/billing/portail` | Adresse du portail client Stripe (moyen de paiement, factures, adresse) |
| `POST` | `/api/dashboard/billing/resiliation` | `{ cancel: true }` résilie (sans engagement) : arrêt à la fin du mois payé. `{ cancel: false }` annule la résiliation |
| `POST` | `/api/dashboard/billing/reprendre` | Site `suspended` sans abonnement en cours : renvoie `checkoutUrl` ; au retour du paiement, le site repasse `live` |
| `POST` | `/api/stripe/webhook` | Webhook Stripe (signature vérifiée) : abonnement, moyen de paiement, factures |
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
| `STRIPE_SECRET_KEY` | secret | Clé secrète Stripe. Absente : la validation met en ligne sans paiement |
| `STRIPE_WEBHOOK_SECRET` | secret | Secret de signature du webhook (`whsec_…`) |
| `STRIPE_PRICE_ID` | secret (optionnel) | Force un prix ; par défaut, le prix dont la clé de recherche est `std35_mensuel` |

En production : `npx wrangler secret put NOM`. En local : fichier `.dev.vars` (modèle : `.dev.vars.example`).

Google Cloud Console > Identifiants > ID client OAuth (application Web), URI de redirection autorisés :
- `https://std35.com/api/auth/callback/google`
- `https://std35.pirate-dev.workers.dev/api/auth/callback/google` (ancienne adresse)
- `http://localhost:3035/api/auth/callback/google` (local)

## Photos (R2)

R2 activé sur le compte et bucket `std35-media` créé le 8 déc. 2026 (indice de région : Europe de l'Ouest), relié au Worker par le binding `MEDIA` dans `wrangler.jsonc`.
Gratuit jusqu'à 10 Go stockés par mois ; la bande passante sortante n'est pas facturée.

## Paiements (Stripe)

Code : `src/lib/billing/stripe.ts`. Le site passe en ligne quand le client a payé, pas avant.

1. Le client clique « Valider et mettre en ligne » → page de paiement Stripe (carte ou SEPA), abonnement mensuel au tarif de sa fiche (`monthly_price_ht_cents` : le tarif fondateur reste bloqué même si le prix public change).
2. Paiement terminé → retour sur `/api/dashboard/billing/retour` **et** webhook `checkout.session.completed` : le premier arrivé relie l'abonnement à la fiche, note la date de début (`commitment_start_date`, gardé seulement comme « client depuis ») et met le site en ligne (`preview_ready` → `live`, ou `suspended` → `live` pour une reprise) ; le second ne change rien.
3. Ensuite, les webhooks tiennent D1 à jour : prochain prélèvement, moyen de paiement, factures (avec PDF Stripe), échecs de prélèvement, résiliation. Abonnement terminé → site `suspended`, jusqu'à ce que le client reprenne l'abonnement (`/api/dashboard/billing/reprendre`, même parcours de paiement).

- **Prix** : produit « Abonnement STD35 », prix mensuel 35 € HT avec la clé de recherche `std35_mensuel` (même code en test et en réel). Pour changer le prix public : créer un nouveau prix et lui transférer la clé ; les abonnés en cours gardent leur prix.
- **Sans engagement** (depuis 2026-12-10) : la colonne `commitment_months` n'est plus utilisée.
- **Portail client** : sa configuration (sans bouton de résiliation) est créée automatiquement au premier usage. La résiliation passe par l'espace client, qui explique que le site passera hors ligne : bouton « Résilier votre contrat » toujours visible, arrêt à la fin du mois payé (`cancel_at_period_end`). Annulable tant que la date n'est pas passée.
- **Relances d'impayés** : réglées dans Stripe (Paramètres > Billing > Abonnements et e-mails > Gérer les paiements échoués). Le délai avant que l'abonnement soit annulé est le « délai avant suspension » des CGV.

### Webhook

Tableau de bord Stripe > Développeurs > Webhooks > Ajouter une destination :
- adresse : `https://std35.com/api/stripe/webhook`
- événements : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.updated`, `invoice.finalized`, `invoice.paid`, `invoice.payment_failed`, `invoice.voided`, `invoice.marked_uncollectible`
- puis `npx wrangler secret put STRIPE_WEBHOOK_SECRET` avec le secret `whsec_…` affiché.

### Tester en local

```bash
stripe login
stripe listen --forward-to localhost:3035/api/stripe/webhook   # affiche le whsec_… à mettre dans .dev.vars
```

Carte de test : `4242 4242 4242 4242`, date future, n'importe quel code. Échec de paiement : `4000 0000 0000 0341` (s'enregistre, puis le prélèvement échoue). SEPA : IBAN `FR1420041010050500013M02606`.
