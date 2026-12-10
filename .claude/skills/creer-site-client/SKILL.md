---
name: creer-site-client
description: Crée de A à Z le site vitrine sur mesure d'un client STD35 à partir de son dossier d'onboarding (fiche Google, photo de la carte, photos, logo), le déploie en aperçu et boucle sur les retours d'Ethan jusqu'à validation. À utiliser dès qu'on demande de créer, refaire ou retoucher le site d'un client STD35.
---

# Créer le site d'un client STD35

Chaque site STD35 est vendu comme **sur mesure**. Ce skill existe pour que ce soit vrai : pas de gabarit, pas de site qui ressemble au précédent, pas de « site fait par une IA ». Les règles de `regles-design.md` sont **obligatoires**, pas des conseils. Un site qui en viole une seule n'est pas envoyé à Ethan.

Avant de commencer, lis en entier :
- `regles-design.md` (règles strictes de design, de motion et de technique)
- `fiche-da.md` (modèle de direction artistique à remplir)
- `sites/_registre.md` à la racine du dépôt (tous les sites déjà faits)

## Entrées

Le dossier du client est dans `sites/<slug>/onboarding/` :
- `google.json` : fiche Google (nom, adresse, téléphone, horaires, catégorie, avis, photos, lien Maps)
- `carte.jpg` (ou plusieurs) : photo de la carte du menu
- `photos/` : photos du lieu et des plats
- `logo.*` si le client en a un

S'il manque l'adresse, le téléphone, les horaires ou la carte, **arrête-toi et dis à Ethan ce qui manque**. N'invente jamais une info.

## Étape 1 — Comprendre le client (pas de code)

1. Lis la carte (photo) et transcris-la dans `sites/<slug>/contenu.json` : catégories, plats, descriptions, prix exacts. Signale à Ethan chaque ligne illisible au lieu de la deviner.
2. Regarde **toutes** les photos. Note : couleurs dominantes de la devanture, de la salle, des plats et du logo ; matières (bois, néon, carrelage, béton…) ; ambiance.
3. Lis les avis Google : relève ce que les clients répètent (le plat star, l'accueil, le prix, la rapidité…). C'est la matière des textes.
4. Classe les photos : utilisables telles quelles, à retoucher, inutilisables.

## Étape 2 — Direction artistique (toujours écrite avant le code)

Remplis `sites/<slug>/fiche-da.md` à partir du modèle `fiche-da.md`. Elle fixe : 3 mots d'ambiance tirés du lieu réel, polices, palette, structure du hero, mise en page, **moment signature** (motion), ton des textes.

Puis vérifie la fiche contre `sites/_registre.md` avec les règles anti-ressemblance de `regles-design.md` (section 8). Si un choix est déjà pris, change-le. Ne passe pas à l'étape 3 tant que la fiche n'est pas conforme.

## Étape 3 — Coder le site

- Projet autonome dans `sites/<slug>/site/` : Next.js (export statique, `output: "export"`), TypeScript, Tailwind CSS. Motion : `motion` (Motion for React) ; GSAP + ScrollTrigger seulement pour une séquence liée au défilement ; Lenis autorisé pour le défilement doux.
- **Tout le contenu modifiable par le client** (carte, horaires, photos, coordonnées, liens) est lu depuis `sites/<slug>/contenu.json`, jamais écrit en dur dans les composants : le client le modifie depuis son espace.
- Composants écrits pour ce site. Interdit de copier les composants d'un autre site client.
- Construis toute la page d'un coup, en suivant la fiche DA à la lettre.

## Étape 4 — Auto-contrôle (obligatoire avant d'envoyer)

1. `npm run build` sans erreur ni avertissement.
2. Captures Playwright en 390 px (mobile) et 1440 px (ordinateur), page entière. Regarde-les vraiment, section par section.
3. Lighthouse mobile : Performance ≥ 90, Accessibilité ≥ 95, Bonnes pratiques ≥ 95, SEO = 100.
4. Passe **toute** la check-list de `regles-design.md` (section 10), ligne par ligne. Corrige chaque point en échec, puis recommence le contrôle.
5. Critique honnête : « Est-ce qu'on pourrait mettre ce site sur un autre resto en changeant juste le nom ? » Si oui, il n'est pas assez sur mesure : retourne à l'étape 2.

## Étape 5 — Aperçu

Déploie sur Cloudflare Pages en aperçu :

```
npx wrangler pages deploy sites/<slug>/site/out --project-name std35-<slug> --branch apercu
```

Envoie à Ethan, et rien d'autre :
- le lien d'aperçu ;
- la DA en 3 lignes (ambiance, polices + palette, moment signature) ;
- ce qui manque ou pose problème (photo floue, prix illisible…).

Puis **attends sa réponse**. Ne mets rien en production sans son « ok ».

## Étape 6 — Boucle de validation

- **« ok » / « validé »** : déploie en production (`--branch main`), passe le site en « validé » dans `sites/_registre.md`, fin.
- **Un retour précis** (« trop sombre », « change le hero », « police trop fine ») : applique **uniquement** ce retour, garde tout le reste, repasse l'étape 4, redéploie sur la même branche `apercu`, renvoie le lien avec une ligne sur ce qui a changé.
- **« refais » / « recommence » sans précision** : demande-lui en une phrase ce qui ne va pas. S'il confirme qu'il veut tout refaire, nouvelle fiche DA **différente sur tous les points** de la précédente (note la DA rejetée dans le registre pour ne pas la reproposer), puis étapes 3 à 5.

Chaque tour de boucle est noté dans `sites/<slug>/historique.md` (date, retour d'Ethan, ce qui a été changé).
