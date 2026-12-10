# Règles de design STD35 — obligatoires

« Doit » et « interdit » ne se négocient pas. Une seule règle violée = le site ne part pas en aperçu. Si une règle t'empêche vraiment de faire un bon site pour ce client, ne la contourne pas : explique pourquoi à Ethan et attends sa réponse.

---

## 1. Typographie

- **2 familles maximum** : une pour les titres, une pour le texte. Une 3e seulement pour les prix ou chiffres (mono ou tabulaire), si la fiche DA la justifie.
- **Interdites en titre** : Inter, Roboto, Arial, Helvetica, Open Sans, Poppins, Montserrat, Lato, Raleway, Nunito, Space Grotesk, Playfair Display, system-ui.
- **Interdites en texte** : Arial, Helvetica, Times New Roman, system-ui, Roboto.
- Polices libres pour usage commercial uniquement (Google Fonts ou Fontshare), auto-hébergées en `woff2`, `font-display: swap`, 2 graisses par famille au maximum.
- Réservoirs d'idées (pas une liste fermée, mais la police doit venir du lieu, pas de l'habitude) :
  - affirmé / street : Anton, Archivo Black, Bricolage Grotesque, Big Shoulders Display, Dela Gothic One, Unbounded, Syne, Clash Display, Cabinet Grotesk, Tanker ;
  - élégant / soir : Instrument Serif, Fraunces, DM Serif Display, Cormorant Garamond, Bodoni Moda, Gambetta, Erode, Boska ;
  - chaleureux / café, boulangerie : Fraunces, Young Serif, Gloock, Caprasimo, Bricolage Grotesque ;
  - texte : DM Sans, Manrope, Figtree, Instrument Sans, Work Sans, Satoshi, General Sans, Switzer, Source Serif 4, Literata.
- Échelle : ratio entre niveaux ≥ 1,333. Titre du hero : `clamp()` avec au moins 40 px sur mobile et 72 px sur ordinateur.
- Gros titres : interlettrage resserré (−0,02 à −0,04 em), interlignage 0,9 à 1,1.
- Texte courant : 16 à 18 px, interlignage 1,5 à 1,7, 65 caractères par ligne au maximum.
- Majuscules seulement pour des étiquettes de 3 mots maximum, interlettrage +0,06 à +0,12 em.
- Jamais de texte justifié. Pas de veuve d'un mot sur les titres (`text-wrap: balance`).

## 2. Couleur

- Palette **tirée du lieu réel** : logo, devanture, salle, plats. Note dans la fiche DA d'où vient chaque couleur.
- Structure : 1 couleur dominante, 1 accent, 2 à 3 neutres **teintés** de la dominante. Pas de gris neutre pur, pas de `#000` pur pour le texte.
- L'accent couvre au maximum 10 % de la surface visible. Il sert aux appels à l'action et à un ou deux détails, pas à la déco.
- **Interdits** : dégradé violet → bleu ou rose → violet, violet ou indigo « par défaut », dégradés arc-en-ciel, effet verre (glassmorphism) sur plus d'un élément, ombres colorées néon sans rapport avec le lieu.
- Contraste WCAG AA minimum : 4,5:1 pour le texte, 3:1 pour le texte ≥ 24 px et les icônes utiles. Vérifié, pas estimé.
- Toutes les couleurs sont des variables CSS (`--couleur-…`) déclarées à un seul endroit.

## 3. Mise en page

- Grille de 12 colonnes, espacements sur une échelle de 8 px (8, 16, 24, 32, 48, 64, 96, 128, 160).
- Le rythme varie : sections de hauteurs et de densités différentes. Jamais 4 sections d'affilée avec la même structure.
- **Au moins une rupture de grille** par page : image qui déborde, éléments qui se chevauchent, texte géant, bande pleine largeur, composition asymétrique.
- **Premier écran (mobile 390 × 844)** : le nom du lieu, ce qu'il sert, une vraie photo et le bouton d'action principal (Appeler, Réserver ou Itinéraire) sont visibles sans défiler.
- Sur mobile : barre d'action fixe en bas (Appeler + Itinéraire, ou Réserver), zones tactiles ≥ 44 × 44 px.
- Ordre de base des infos utiles, adaptable : ce qu'on mange → où et quand (adresse, horaires, carte Maps) → comment venir ou commander → avis. La carte du menu est accessible en un clic depuis le premier écran.
- **Interdits** :
  - hero centré « titre + sous-titre + deux boutons » sur fond uni ou dégradé ;
  - rangée de 3 cartes identiques « icône + titre + petit texte » ;
  - icônes génériques décoratives (fourchette, toque, étoiles) et émojis comme icônes ;
  - carrousel automatique dans le hero ;
  - pop-up, bandeau newsletter, compte à rebours ;
  - bloc « Nos valeurs », « Pourquoi nous choisir », statistiques inventées (« +10 000 clients satisfaits »).

## 4. Motion design

Le mouvement sert à guider le regard, à montrer la hiérarchie et à répondre aux actions. Un mouvement qui ne fait rien de tout ça est supprimé.

- **Un moment signature obligatoire** par site : une animation propre à ce lieu, liée à son identité, décrite dans la fiche DA (ex. : la carte qui se déplie comme un vrai menu, le néon de la devanture qui s'allume au chargement, les tacos qui se garnissent au défilement). Jamais deux sites avec le même moment signature.
- En dehors du moment signature : entrées discrètes seulement.
- Durées : micro-interactions 150 à 250 ms ; entrées 400 à 700 ms ; rien au-delà de 900 ms, sauf le moment signature (1,6 s maximum, une seule fois).
- Courbes : jamais `linear` (sauf défilement continu type bandeau) ni `ease` par défaut. Entrées : `cubic-bezier(0.16, 1, 0.3, 1)` ; sorties : `cubic-bezier(0.7, 0, 0.84, 0)` ; ressorts Motion autorisés avec amortissement suffisant pour ne pas rebondir plus d'une fois.
- On anime uniquement `transform` et `opacity` (et `clip-path` pour les révélations). Jamais `width`, `height`, `top`, `left`, `margin`.
- Entrées au défilement : une seule fois (`once`), déplacement de 16 à 40 px maximum, décalage entre éléments de 40 à 80 ms, déclenchement quand 20 % de l'élément est visible.
- **Interdit** de mettre le même fondu-montée sur chaque bloc de la page.
- Rien n'empêche ni ne retarde la lecture : le contenu du premier écran est visible en moins de 300 ms, pas d'écran de chargement, pas de défilement bloqué ni détourné (scroll-jacking), parallaxe de 15 % maximum.
- Chaque élément cliquable a un état survol, un état appuyé et un focus clavier visible (contour net, jamais `outline: none` sans remplacement).
- `prefers-reduced-motion: reduce` : toutes les animations sont coupées ou remplacées par un simple fondu de 150 ms. Lenis est désactivé dans ce cas.
- 60 images par seconde sur un téléphone moyen : pas de flou animé, pas d'ombre animée, pas plus de 2 animations continues à l'écran.

## 5. Images

- **Uniquement les vraies photos du client.** Jamais de plat, de salle ou de personne générés par IA. Jamais de photo de banque d'images.
- Si les photos sont insuffisantes ou mauvaises : dis-le à Ethan et compose une page où la typographie et la couleur portent le design, plutôt que de combler.
- Retouche homogène sur tout le site (même balance des blancs, même contraste, même grain). Détourage (rembg) seulement si la fiche DA le prévoit.
- Formats AVIF ou WebP, tailles adaptées à l'écran (`srcset`), `width` et `height` toujours renseignés, chargement différé sauf l'image du hero (chargée en priorité).
- Chaque image a un texte alternatif utile (« Burger double cheddar et frites maison »), ou `alt=""` si elle est purement décorative.

## 6. Textes

- **Vouvoiement**, toujours.
- Phrases courtes, concrètes, au présent. Les textes viennent des faits réels : la carte, la fiche Google, ce que répètent les avis.
- **Interdit d'inventer** : année de création, nom du chef, labels, « fait maison », provenance des produits, chiffres. Si une info n'est pas dans le dossier, elle n'est pas sur le site.
- **Expressions interdites** : « Bienvenue sur notre site », « passion », « savourez », « voyage culinaire », « une explosion de saveurs », « des produits frais et de qualité », « n'hésitez pas à », « découvrez », « l'art de », « au cœur de », « niché », « incontournable », « expérience unique », « ravira vos papilles ».
- Avis : uniquement de vrais avis de la fiche Google, recopiés sans modification, avec le prénom tel qu'affiché, la note et la mention « Avis Google ». Jamais d'avis réécrits ou inventés.
- Aucun lorem ipsum, aucun texte provisoire, aucun « à venir ».

## 7. Technique et référencement local

- Lighthouse mobile : Performance ≥ 90, Accessibilité ≥ 95, Bonnes pratiques ≥ 95, SEO = 100.
- Poids total de la page < 1,5 Mo au premier chargement ; JavaScript < 150 Ko compressé.
- Aucun défilement horizontal de 320 px à 1920 px.
- HTML sémantique : un seul `h1`, titres dans l'ordre, `nav`, `main`, `footer`, liens « Appeler » en `tel:`, itinéraire vers Google Maps.
- `<title>` : « Nom du lieu — type de cuisine à Ville ». Meta description de 140 à 160 caractères, écrite pour ce lieu.
- Données structurées JSON-LD `Restaurant` (ou le type schema.org du métier) : nom, adresse, téléphone, horaires, lien vers la carte, gamme de prix si connue.
- Image Open Graph propre au site, favicon tiré du logo ou de l'initiale.
- Horaires affichés avec l'état « Ouvert / Fermé maintenant », calculé sur le fuseau Europe/Paris.

## 8. Anti-ressemblance

Avant de coder, compare la fiche DA avec `sites/_registre.md` :

- Police de titre : interdite si elle est utilisée par l'un des **5 derniers** sites.
- Couleur dominante : interdite si elle est proche (même famille de teinte et luminosité voisine) de celle de l'un des **3 derniers** sites.
- Structure du hero : interdite si identique à celle de l'un des **3 derniers** sites.
- Moment signature : jamais deux fois le même, sur aucun site.
- Une DA refusée par Ethan n'est jamais reproposée.

Après validation, ajoute le site au registre avec tous ces éléments.

## 9. Ce qui fait un site « IA »

Ces signes sont interdits, même isolés :

- dégradé violet, fond sombre + lueurs violettes « tech » sans rapport avec le lieu ;
- cartes aux coins très arrondis avec ombre douce partout ;
- titre en dégradé de couleur ;
- sections toutes centrées ;
- icônes Lucide décoratives devant chaque titre ;
- boutons pilules identiques à toutes les sauces ;
- texte « marketing » vide qui pourrait décrire n'importe quel restaurant.

## 10. Check-list avant l'aperçu

Coche chaque ligne dans `sites/<slug>/historique.md`. Une seule case vide = pas d'envoi.

- [ ] Fiche DA remplie et conforme au registre (section 8)
- [ ] 2 familles de polices maximum, aucune police interdite
- [ ] Palette tirée du lieu, contrastes AA vérifiés, aucune couleur interdite
- [ ] Premier écran mobile : nom, ce qu'il sert, vraie photo, bouton d'action
- [ ] Barre d'action fixe sur mobile, zones tactiles ≥ 44 px
- [ ] Au moins une rupture de grille, aucun motif interdit (section 3)
- [ ] Moment signature présent, unique, ≤ 1,6 s
- [ ] Animations : `transform`/`opacity`/`clip-path` seulement, durées et courbes conformes
- [ ] `prefers-reduced-motion` testé
- [ ] États survol, appuyé et focus sur tous les éléments cliquables
- [ ] Uniquement les vraies photos du client, retouche homogène, `alt` renseignés
- [ ] Aucun fait inventé, aucune expression interdite, vouvoiement partout
- [ ] Avis = vrais avis Google, non modifiés, attribués
- [ ] Tout le contenu modifiable vient de `contenu.json`
- [ ] Lighthouse mobile aux seuils, poids et JS sous les limites
- [ ] Aucun défilement horizontal de 320 à 1920 px
- [ ] Title, meta, JSON-LD, Open Graph, favicon
- [ ] État « Ouvert / Fermé » juste
- [ ] Le test du nom : on ne pourrait pas mettre ce site sur un autre resto en changeant juste le nom
