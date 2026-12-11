# STD35 — Sites vitrines en abonnement

> Nom provisoire : **STD35** (std35.com). Projet d'Ethan, micro-entrepreneur.
> Dernière mise à jour : 11 décembre 2026.

## En une phrase

On crée et on héberge des sites vitrines pour les commerces de proximité. La création est offerte, le client paie **un seul abonnement à 35 € HT/mois**, tout compris.

## L'offre

| | |
| --- | --- |
| **Prix** | 35 € HT/mois, prélèvement automatique (carte ou SEPA) |
| **Création** | Offerte |
| **Engagement** | Aucun : résiliable à tout moment, arrêt à la fin du mois payé |
| **Inclus** | Création du site, hébergement, nom de domaine, HTTPS, site adapté au mobile, bouton appeler ou réserver, visibilité Google, menu, horaires, photos et coordonnées modifiables par le client depuis son espace, 3 demandes de modification par jour (design ou code du site) |
| **Pas inclus** | Refonte complète, rédaction de longs textes, shooting photo, création de logo |
| **Délai** | En ligne en 7 jours maximum |

**Conditions**
- Le nom de domaine est enregistré **au nom du client**.
- Le site appartient à STD35. Il reste en ligne tant que le client paie. S'il résilie, le site passe hors ligne à la fin du dernier mois payé ; il revient en ligne dès que le client reprend l'abonnement depuis son espace.
- Impayé : Stripe relance pendant 14 jours, puis l'abonnement est annulé et le site passe hors ligne jusqu'à ce que le client repaie.
- Prix toujours annoncé **HT**, pour que rien ne change pour le client le jour où la TVA s'applique.

**Offre de lancement : 10 clients fondateurs**
- 35 € HT/mois **bloqué à vie**, même si le prix augmente ensuite.
- **Rien à payer tant que le site n'est pas en ligne et validé.**
- En échange : un témoignage, un avis Google, le droit de montrer leur site comme référence.

## Cibles

1. **Restaurants d'abord** (fast-food, burgers, tacos, pizza, cafés, bistrots), en commençant par les restos **sans site** ou avec un site très vieux, et les **nouvelles ouvertures**.
2. Ensuite, tous les commerces : coiffeurs, instituts, boulangeries, artisans…

Offre indépendante de Revna : marque, site et clients séparés.

## Production

Chaque site est **créé sur mesure par Claude Code**, automatiquement, à partir de la fiche du client (décision du 2026-12-10 : plus de template unique ni de styles Street / Nuit / Clair, Claude invente un style pour chaque commerce).

- **Sites clients** : HTML + CSS légers, un repo privé à part (`std35-sites`), servis par un Worker Cloudflare qui remplit chaque page avec les données à jour du client (carte, horaires, infos modifiées depuis son espace = en ligne tout de suite).
- **Création** : la fiche envoyée lance une GitHub Action (Claude Code + vérifs automatiques), l'aperçu arrive dans l'admin, je valide ou je fais refaire, puis le client le reçoit. Détails : section « Création automatique des sites » de `cloudflare/worker-api-spec.md`.
- **Photos** : détourage automatique (rembg), retouche homogène. Jamais de faux plats générés par IA : on améliore les vraies photos du client.
- **Hébergement** : Cloudflare (Workers, R2, D1) ; domaines des clients via Cloudflare for SaaS (100 gratuits).

## Process pour chaque client

1. Contrat signé (et premier paiement, sauf clients fondateurs).
2. Contenu reçu : menu, photos, horaires, logo, liens.
3. Site créé à partir du template et déployé sur une adresse d'aperçu.
4. Le client valide (2 séries de retouches comprises).
5. Achat du nom de domaine au nom du client, connexion DNS.
6. Checklist qualité, mise en ligne, envoi du lien final.

**Checklist avant livraison** : affichage iPhone, Android et ordinateur · boutons appeler et réserver fonctionnels · menu, prix et horaires conformes · zéro faute · Google Maps, mentions légales, titre de page et icône · chargement rapide, HTTPS.

## Plateforme STD35

- **Landing page** (v2, en ligne) : hero ciel bleu et nuages roses, iPhone 3D (three.js) posé sur un socle qui affiche 4 sites d'exemple (café, sushi, burger, pizzeria), puis étapes, inclus, tarif + FAQ, appel à créer son espace client. Textes et liens dans `src/config/site.ts`, images et modèle 3D dans `public/lp/`. Les boutons mènent à l'espace client (`/dashboard/connexion`).
- **Paiement** (branché, en mode test) : le client valide son aperçu → page de paiement Stripe (carte ou SEPA) → abonnement mensuel et mise en ligne. Portail client Stripe pour la carte et les factures ; bouton « Résilier votre contrat » toujours visible dans l'espace client, sans engagement : arrêt à la fin du mois payé. Site suspendu : bouton « Remettre mon site en ligne » qui repasse par le paiement. Détails : section « Paiements » de `cloudflare/worker-api-spec.md`.
- **Espace client** : vrais comptes (Google ou email + mot de passe, Better Auth), données dans Cloudflare D1, aperçu et statut du site, carte, horaires, infos et photos, demandes de modification (3 par jour), factures. Détails : `cloudflare/worker-api-spec.md`.

## Marketing : les 10 premiers clients

**Principe** : prospection directe. J'arrive chez le commerçant avec **son site déjà fait**.

| Priorité | Canal |
| --- | --- |
| 1 | Démo personnalisée (aperçu de leur site avec leurs vraies photos) |
| 1 | Terrain : 2 après-midis par semaine, entre 15 h et 17 h, démo sur le téléphone + carte avec QR code |
| 1 | Nouvelles ouvertures (vitrines « bientôt ouverture », Instagram, annuaire-entreprises.data.gouv.fr) |
| 2 | DM Instagram et email (10 par jour, relances à J+3 et J+7), téléphone, audit de fiche Google offert |
| 3 | Parrainage (1 mois offert au client et au filleul), partenaires relais, contenu TikTok/Instagram avant/après |

**Accroche** : « Votre site créé gratuitement, 35 €/mois tout compris, rien à payer au départ. »

**Chiffres à suivre chaque dimanche** : contacts (objectif 50/semaine), réponses, démos montrées (5/semaine), clients signés (1 à 2/semaine), objections.

## Les chiffres

Par client et par mois : 35 € HT − cotisations (≈ 8,75 €) − domaine (≈ 1,25 €) − hébergement (≈ 0 à 1 €) = **≈ 25 € net**.

| Clients | Chiffre d'affaires / mois | Net / mois |
| --- | --- | --- |
| 50 | 1 750 € | ≈ 1 250 € |
| 100 | 3 500 € | ≈ 2 500 € |
| 200 | 7 000 € | ≈ 5 000 € |

**Seuils à surveiller (2026)**
- **TVA** : franchise jusqu'à 37 500 € de chiffre d'affaires par an pour les services, soit environ **89 clients**.
- **Micro-entreprise** : plafond de 83 600 € par an pour les services, soit environ **199 clients** (Revna comprise si elle est dans la même micro-entreprise). Au-delà : passage en société.

Taux de cotisation approximatif, à vérifier sur le site de l'URSSAF.

## Référencement (Google et IA)

- **Indexé sur Google** (vérifié le 11 décembre 2026, recherche `site:std35.com`) : landing, CGV, mentions légales, et à tort des pages de l'espace client, désormais en noindex.
- **Fichiers pour les moteurs**, générés depuis `src/config/site.ts` : `/sitemap.xml` (`src/app/sitemap.ts`, à compléter à chaque nouvelle page publique), `/robots.txt` (`src/app/robots.ts`, tout ouvert sauf `/api/`, IA autorisées), `/llms.txt` (`src/app/llms.txt/route.ts`, présentation de STD35 pour les IA).
- **Landing** : titre et description avec « site internet pour restaurant », lien canonique, image de partage `public/og.jpg`, données structurées JSON-LD (entreprise, offre à 35 € HT/mois, FAQ) dans `src/lib/seo/json-ld.ts`.
- **Espace client et admin** : `noindex`. Ne pas les bloquer dans `robots.txt`, sinon Google ne lit pas le noindex.
- **Cloudflare** : blocage des robots IA désactivé (à laisser ainsi pour être cité par ChatGPT, Claude, Perplexity).
- **Blog** (`/blog`) : voir la section Blog ci-dessous.
- **À faire à la main** : Google Search Console et Bing Webmaster Tools (validation par DNS, envoi du sitemap), fiche Google Business Profile, mentions de STD35 sur d'autres sites (annuaires, réseaux, articles).

## Blog

Articles pour le référencement (questions que se posent les restaurateurs et les commerçants). Lien « Blog » dans la nav de la landing.

- **Un article = un fichier** `content/blog/<adresse>.md` (Markdown + en-tête : titre, description, date, cible `restaurants` | `local` | `metiers`, recherche visée, image). Modèle complet : `content/blog/_exemple.md`. Publier = merger la PR qui ajoute le fichier.
- **Brouillons** : fichier qui commence par `_` ou `brouillon: true`. Pour les voir en local : `BLOG_BROUILLONS=1 npm run dev`.
- **Build** : `scripts/blog-build.mjs` (lancé tout seul avant `dev` et `build`, ou `npm run blog`) lit les articles, vérifie l'en-tête et les images, et écrit `src/lib/blog/articles.generated.json`. Une erreur arrête le build.
- **Pages** : `src/app/blog/` (liste + une page statique par article), styles `src/components/blog/blog.css`, textes dans `site.blog` (`src/config/site.ts`).
- **Automatique** : sitemap, llms.txt, données structurées (BlogPosting signé « L'équipe STD35 », fil d'Ariane), sommaire à partir de 3 parties, encadré de l'offre en fin d'article (et là où le texte met `<!-- offre -->`), « À lire aussi ».
- **Articles `metiers`** : l'offre n'est pas encore ouverte aux autres commerces, l'encadré propose une liste d'attente (table `waitlist`, migration `0004`, route `/api/liste-attente`).
- **À venir** : skill d'écriture d'articles (un article chaque samedi matin par GitHub Action, ou depuis l'admin), validation dans une section Blog de l'admin.

## Feuille de route

| Période | Objectif |
| --- | --- |
| Semaines 1-2 (à partir du 30 nov.) | Nom de marque, activité de la micro-entreprise vérifiée, CGV et contrat, abonnement Stripe, fiche Google Business, cartes QR, liste de 100 commerces |
| Semaine 2-3 | Template codé, hébergement en place, 3 démos pour de vrais restos de ma ville, landing page en ligne |
| Semaines 4-5 (fêtes) | Premiers contacts à petit volume, 10 démos légères prêtes, premier client fondateur |
| Semaines 6-8 (janvier) | Prospection à fond, parrainage dès le 3e client |
| Fin janvier 2027 | 10 clients fondateurs (5 serait déjà un très bon départ) |

## Décisions encore ouvertes

- [ ] Nom définitif (STD35 provisoire) : vérifier le .fr/.com, l'INPI et les réseaux sociaux
- [ ] Ville et rayon de départ pour la prospection sur place
- [x] Plus d'engagement de 12 mois (2026-12-10) : pas de rachat du site, il est coupé puis remis en ligne quand le client repaie
- [x] Délai avant suspension en cas d'impayé : 14 jours de relances Stripe
- [x] Contenus d'un site suspendu gardés 14 jours après la fin de l'abonnement, puis supprimés (suppression pas encore automatisée)
- [x] Boutons de la landing branchés sur l'espace client (`/dashboard/connexion`) ; lien de prise de rendez-vous toujours optionnel (`site.links.booking`)
- [ ] Troisième style de design (clair)

## Documents liés

- Business plan et plan marketing : https://claude.ai/artifact/MVRCweiVBwLAUrt1Tg21tU
- Maquette de la landing page : https://claude.ai/artifact/5GTzBitrWZt6ipBZncjDQR

## Développement (code du site)

Le code est à la racine du dépôt : landing page de STD35 (puis paiement Stripe et espace client). Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui.

### Lancer en local

```bash
npm install
cp .dev.vars.example .dev.vars   # puis remplir BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run db:migrate:local         # crée la base D1 locale
npm run dev -- -p 3035
```

Puis ouvrir http://localhost:3035 (espace client : http://localhost:3035/dashboard/inscription).

Tester la version Cloudflare exacte (build OpenNext + Worker local, port 8787) : `npm run preview`.

### Où modifier quoi

| Quoi | Où |
| --- | --- |
| Tous les textes et liens du hero | `src/config/site.ts` |
| Lien de prise de rendez-vous (Cal.com…) : les 3 boutons y mènent | `site.links.booking` dans `src/config/site.ts` |
| Lien Instagram (masqué si vide) | `site.links.instagram` |
| Identité, SIRET, hébergeur (mentions légales) | `src/config/legal.ts` |
| Couleurs | bloc `@theme` en haut de `src/app/globals.css` |
| Espace client : échelle typo (6 tailles en jetons `text-title`… `text-meta`), espacements, rayons | en-tête « Espace client » de `src/app/globals.css` ; briques (boutons, champs, badges, barre d'enregistrement) dans `src/components/dashboard/ui.tsx` |
| Espace client : pages | `src/components/dashboard/*-view.tsx` (vue d'ensemble, menu, horaires, infos, modifications, abonnement, paramètres) |
| La page d'accueil (carte blanche : nav + hero) | `src/app/page.tsx`, `src/components/landing/hero.tsx` |
| Pages connexion, inscription, bienvenue, mot de passe | `src/app/dashboard/(compte)/`, formulaires dans `src/components/auth/` |
| Pages de l'espace client (protégées) | `src/app/dashboard/(espace)/`, vues dans `src/components/dashboard/` |
| Réglages des comptes (Google, durée de session, emails) | `src/lib/auth/server.ts` |
| Lecture / écriture des données client dans D1 | `src/lib/dashboard/server.ts` |
| Écran admin (liste des clients, fiche, demandes) | `src/app/admin/`, `src/components/admin/`, requêtes dans `src/lib/admin/server.ts` |
| Paiements Stripe (abonnement, factures, webhook, résiliation) | `src/lib/billing/stripe.ts`, routes `src/app/api/dashboard/billing/` et `src/app/api/stripe/webhook/` |

### À savoir

- Le site tourne sur Cloudflare Workers avec l'adaptateur OpenNext (`open-next.config.ts`, `wrangler.jsonc`) : pages serveur, routes `/api/...` et comptes clients sur le même Worker « std35 ». Réglages du Worker : dossier racine : la racine du dépôt, build `npx opennextjs-cloudflare build`, déploiement `npx wrangler deploy`. Chaque push sur `main` redéploie.
- Base de données : Cloudflare D1 `std35-db`, schéma dans `cloudflare/migrations/`. Comptes : Better Auth (`src/lib/auth/server.ts`). Tout est expliqué dans `cloudflare/worker-api-spec.md`.
- Après une modification de `wrangler.jsonc` : `npm run cf-typegen` (met à jour `cloudflare-env.d.ts`).
- Version de Node fixée à 22 dans `.node-version` (lue par Cloudflare au build).
- Dans `globals.css`, une classe CSS classique (`.ma-classe { … }`) est retirée du CSS final : écrire `@utility ma-classe { … }` à la place (voir `hero-glow`, `shine-border`).
- Le site est en sombre (`dark` sur `<html>`), sauf la carte du hero qui porte la classe `light` : dedans, les variables shadcn repassent en clair et les classes `dark:` ne s'appliquent plus.
- Polices : Inter partout, Instrument Serif pour le grand titre du hero (classe `font-display`), chargées dans `src/app/layout.tsx`.
- Les traînées colorées couvrent tout le site : le canvas est monté une seule fois dans `src/app/layout.tsx`.
- Effet de traînées, machine à écrire et bordure brillante du hero : `src/components/ui/hero-designali.tsx`. L'effet se coupe tout seul si le visiteur a demandé à réduire les animations.
- Mentions légales : remplir `src/config/legal.ts` (les champs vides s'affichent « À compléter » sur la page).
- `npm run build` doit passer sans erreur avant toute mise en ligne.
