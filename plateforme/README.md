# Plateforme STD35

Landing page et espace client de STD35. Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase (comptes + données), hébergé sur Cloudflare Workers via OpenNext.

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis coller l'URL et la clé anon du projet Supabase
npm run dev -- -p 3035
```

Puis ouvrir http://localhost:3035 (et http://localhost:3035/connexion pour l'espace client).
Sans les variables Supabase, la landing marche et l'espace client affiche « bientôt ouvert ».

`npm run preview` construit la version Cloudflare et la sert en local (runtime Workers, comme en prod).

## Où modifier quoi

| Quoi | Où |
| --- | --- |
| Tous les textes et liens du hero | `src/config/site.ts` |
| Lien de prise de rendez-vous (Cal.com…) : les 3 boutons y mènent | `site.links.booking` dans `src/config/site.ts` |
| Lien Instagram (masqué si vide) | `site.links.instagram` |
| Identité, SIRET, hébergeur (mentions légales) | `src/config/legal.ts` |
| Couleurs | bloc `@theme` en haut de `src/app/globals.css` |
| La page d'accueil (carte blanche : nav + hero) | `src/app/(site)/page.tsx`, `src/components/landing/hero.tsx` |
| Pages connexion, inscription, mot de passe | `src/app/(espace)/connexion`, `inscription`, `mot-de-passe-oublie`, `nouveau-mot-de-passe` |
| Onboarding (infos du commerce après l'inscription) | `src/app/(espace)/bienvenue` |
| Dashboard client (vue d'ensemble, contenu, modifications, abonnement, paramètres) | `src/app/(espace)/dashboard/page.tsx` + `src/components/espace/dashboard/` |
| Styles de l'espace client (repris de Revna) | `src/components/espace/styles.ts` |
| Schéma de la base | `supabase/migrations/` |

## Espace client : comment ça marche

Parcours : **inscription** (nom, email, mot de passe, code à 6 chiffres reçu par email) → **bienvenue** (nom du commerce, activité, ville) → **dashboard**.

| Onglet | Rôle |
| --- | --- |
| Vue d'ensemble | Frise du parcours (contenu → création → validation → en ligne), prochaine action, bouton « Valider mon site » pendant l'aperçu |
| Mon contenu | Description, logo, photos, menu (texte ou photo/PDF), horaires, liens, style (Street / Nuit / Clair), puis « Envoyer à STD35 » |
| Modifications | 2 séries de retouches pendant l'aperçu, puis 1 modification par mois une fois en ligne (quotas vérifiés en base) |
| Abonnement | Offre et statut. Le paiement Stripe n'est pas encore branché (bouton « Gérer » désactivé) |
| Paramètres | Commerce, nom, mot de passe |

**Ce que je fais moi (Supabase → Table Editor)**, table `sites`, une ligne par client :
- `status` : `attente_contenu` → `en_creation` → `apercu` → `valide` → `en_ligne` (ou `suspendu`). Le client fait seul deux passages : envoi du contenu (→ `en_creation`) et validation de l'aperçu (→ `valide`). Une demande de retouche repasse le site en `en_creation`.
- `preview_url`, `live_url`, `domain`, `launched_at`, `founder` (client fondateur), `admin_note` (message affiché au client).
- Le contenu envoyé est dans `site_content`, les fichiers dans Storage → bucket `contenu` (un dossier par client), les demandes dans `change_requests` (passer `status` à `en_cours` puis `faite`).

## Mise en place (une seule fois)

**1. Supabase** (projet dédié « STD35 », séparé de Revna)
1. Créer le projet (région Europe), puis SQL Editor → coller et exécuter `supabase/migrations/20261201000000_espace_client.sql` (tables, RLS, quotas, bucket `contenu`).
2. Authentication → Sign In / Providers → Email : confirmation d'email activée, **Email OTP Length = 6**.
3. Authentication → Email Templates → « Confirm signup » : le message doit contenir `{{ .Token }}` (le code à 6 chiffres), pas seulement le lien.
4. Authentication → URL Configuration : Site URL = l'adresse du site ; Redirect URLs = `https://<domaine>/auth/callback` et `http://localhost:3035/auth/callback`.
5. Pour la prod : brancher un SMTP (Resend par exemple), l'envoi d'emails intégré de Supabase est très limité.

**2. Cloudflare** (Worker « std35 » → Settings → Build)
- Build command : `npx opennextjs-cloudflare build`
- Deploy command : `npx opennextjs-cloudflare deploy`
- Variables de **build** : `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (les `NEXT_PUBLIC_*` sont figées au build, les mettre seulement en variables d'exécution ne suffit pas).

## À savoir

- Le site n'est plus un export statique : OpenNext adapte la sortie de `next build` pour Cloudflare Workers (`open-next.config.ts`, `wrangler.jsonc`, dossier `.open-next/` généré). L'aperçu GitHub Pages a été retiré pour cette raison.
- Auth : **`src/middleware.ts` et pas `proxy.ts`**. Next 16 recommande `proxy.ts`, mais il tourne sur Node.js, qu'OpenNext pour Cloudflare ne gère pas encore. Le middleware (runtime edge) rafraîchit la session Supabase et protège `/dashboard` et `/bienvenue`.
- Les écritures du dashboard passent directement par Supabase depuis le navigateur : c'est la RLS (policies dans la migration) qui garantit qu'un client ne voit et ne modifie que son commerce. Les changements de statut passent par des fonctions SQL (`submit_site_content`, `validate_site`).
- Version de Node fixée à 22 dans `.node-version` (lue par Cloudflare au build).
- Dans `globals.css`, une classe CSS classique (`.ma-classe { … }`) est retirée du CSS final : écrire `@utility ma-classe { … }` à la place (voir `hero-glow`, `shine-border`). L'espace client injecte donc ses styles via `<style>` (comme le dashboard Revna).
- La landing est en sombre (`dark` sur `<html>`), sauf la carte du hero qui porte la classe `light`. L'espace client est en clair.
- Polices : Inter partout, Instrument Serif pour le grand titre du hero (classe `font-display`), chargées dans `src/app/layout.tsx`.
- Les traînées colorées couvrent les pages publiques seulement : le canvas est monté dans `src/app/(site)/layout.tsx`.
- Effet de traînées, machine à écrire et bordure brillante du hero : `src/components/ui/hero-designali.tsx`. L'effet se coupe tout seul si le visiteur a demandé à réduire les animations.
- Mentions légales : remplir `src/config/legal.ts` (les champs vides s'affichent « À compléter » sur la page).
- `npm run build` doit passer sans erreur avant toute mise en ligne.
