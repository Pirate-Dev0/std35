---
name: ecrire-article
description: Écrit un article du blog std35.com (SEO, pour restaurateurs, commerçants du Val-d'Oise et autres métiers), de la recherche du sujet à la PR prête à valider. À utiliser chaque samedi (GitHub Action) ou quand Ethan demande un article, avec ou sans sujet imposé.
---

# Écrire un article du blog STD35

Tu écris **un** article qui doit se classer sur Google pour une vraie recherche de restaurateur ou de commerçant, et donner envie de passer à STD35 sans le dire à chaque ligne. Un article générique, que n'importe quel blog aurait pu publier, est un échec même s'il passe les vérifications.

Publication : l'article est un fichier `content/blog/<adresse>.md` sur une branche `article/<adresse>`, et la PR est l'aperçu. Ethan valide (merge = en ligne), demande une retouche ou jette. Tu ne merges jamais toi-même et tu ne pousses jamais sur `main`.

Fichiers utiles :
- `content/blog/_exemple.md` : tout ce que le format sait afficher (en-tête, tableau, image, `<!-- offre -->`).
- `scripts/blog-build.mjs` (en tête : la liste des champs) ; `scripts/blog-verifier.mjs` ; `scripts/blog-couverture.mjs`.
- `src/config/site.ts` : l'offre officielle (prix, FAQ, offre de lancement). **Seule source** pour ce que tu dis de STD35.
- [strategie.md](strategie.md) : cibles, rotation, réserve de sujets, règles du contenu local.

## 1. Choisir le sujet

Si Ethan impose un sujet ou une cible, prends-le et passe à l'étape 2.

1. Liste ce qui existe déjà : `content/blog/*.md` (champs `motCle`, `cible`, `date`) **et** les articles en attente : `git ls-remote --heads origin 'article/*'` (et `gh pr list --search "head:article/"` si `gh` marche). Ne reprends jamais un mot-clé déjà visé, même proche (« prix site restaurant » et « combien coûte un site de restaurant » = le même article).
2. Choisis la cible avec la rotation de [strategie.md](strategie.md).
3. Prends un sujet de la réserve de cette cible, ou trouve mieux. Pour le sujet retenu, fais 2 ou 3 recherches web (le mot-clé tel quel, puis une variante en question) et regarde :
   - ce qui se classe aujourd'hui (sites de mairies, grosses plateformes, agences, forums) ;
   - les questions associées (« Autres questions posées », forums, avis) : elles donnent tes H2 ;
   - ce qui manque ou est faux dans ces pages : c'est ton angle.
   Si la première page n'est que des géants sur une intention qui ne nous concerne pas (ex. « logiciel de caisse »), change de mot-clé : vise une variante plus précise (« longue traîne »).
4. Arrête un **mot-clé principal** (2 à 5 mots, comme on le tape dans Google) et un **angle** en une phrase : ce que l'article apporte que les pages déjà classées n'apportent pas.

## 2. Rechercher

- Chaque chiffre, prix, obligation légale ou date vient d'une page que tu as **ouverte pendant cette session**, et elle est en lien dans le texte. Sources à privilégier : service-public.fr / entreprendre.service-public.fr, economie.gouv.fr (DGCCRF), legifrance.gouv.fr, CNIL, INSEE, aide de Google (support.google.com), sites officiels des outils cités, CCI et collectivités du Val-d'Oise pour le local.
- Prix des concurrents ou des outils : seulement relevés sur leur page, avec le mois (« en décembre 2026, … »). Pas de dénigrement nominatif.
- Si tu ne trouves pas de source pour une affirmation, tu l'enlèves ou tu la dis comme un ordre de grandeur prudent (« souvent plusieurs centaines d'euros ») sans chiffre inventé.
- STD35 n'a **pas encore de clients** : aucun « nos clients », aucun témoignage, aucun chiffre d'activité, aucune étude de cas inventée. Tu peux parler de la méthode (création en 7 jours, le client modifie sa carte lui-même…) telle qu'écrite dans `site.ts`.

## 3. Écrire

Lis d'abord les règles d'écriture ci-dessous en entier, puis écris tout l'article d'un coup, puis relis-le comme un restaurateur pressé qui le lit sur son téléphone entre deux services.

**En-tête** (voir `_exemple.md`) :
- `titre` (H1) : la question ou la promesse, naturelle, avec le mot-clé. 70 caractères max.
- `titreSeo` : seulement si le H1 dépasse 60 caractères ou si une version plus courte se classe mieux. 50 à 60 caractères, mot-clé au début si possible, année seulement si le contenu dépend de l'année (prix, loi).
- `description` : 120 à 160 caractères, contient le mot-clé, donne la réponse ou ce qu'on apprend (pas « Découvrez… »). Elle s'affiche sous le titre : le 1er paragraphe ne doit pas la répéter.
- `date` : aujourd'hui (AAAA-MM-JJ). `cible`, `motCle`. `image` + `imageAlt` si une couverture est faite (étape 4).
- L'adresse (nom du fichier) : le mot-clé en minuscules et tirets, sans mots vides ni année (`prix-site-internet-restaurant.md`).

**Plan** :
1. Premier paragraphe : la réponse directe en 2 ou 3 phrases, avec le mot-clé. C'est ce que Google et les IA reprennent.
2. 4 à 8 H2, formulés comme les questions que les gens posent (issues de l'étape 1). Un H2 reprend le mot-clé ou une variante proche. H3 seulement pour découper un H2 long.
3. Au moins un élément concret qui n'existe pas ailleurs : un tableau comparatif avec des prix sourcés et datés, une liste à cocher, un calcul fait pour un resto type (« un resto qui fait 40 commandes par semaine… »), un exemple de texte prêt à copier (réponse à un avis, description Google…).
4. `<!-- offre -->` une fois, au milieu, juste après le passage où STD35 répond naturellement au problème (pas dans l'intro, pas au début). Pour la cible `metiers`, l'encadré devient la liste d'attente tout seul : le texte ne promet pas que STD35 fait déjà leur site.
5. Une dernière partie utile : « Questions fréquentes » (3 à 5 H3 courts) **ou** « Par où commencer » (3 étapes). Pas de « En conclusion ».

**Liens** : 2 à 4 liens internes (`/#tarif`, `/#faq`, d'autres articles `/blog/<adresse>` seulement s'ils sont **déjà sur `main`** : un article encore en PR peut être jeté, le lien serait cassé), au moins 1 lien externe vers chaque source utilisée. Le texte du lien dit où il mène (jamais « ici »). Tu peux ajouter, dans **un** article déjà publié et proche, une phrase avec un lien vers le nouveau (sans toucher à son `maj`).

**Longueur** : 1 200 à 2 000 mots. Plus long seulement si le sujet l'exige ; jamais de remplissage pour atteindre un nombre.

### Règles d'écriture (style STD35)

- **Vouvoiement**, phrases courtes, mots simples. On parle à un patron de resto, pas à un marketeur : « clients », « téléphone », « Google », pas « audience », « mobile-first », « SEO » (ou alors expliqué une fois).
- **Concret d'abord** : un exemple, un chiffre sourcé, une action. Chaque paragraphe doit apprendre quelque chose ; s'il ne fait que répéter, supprime-le.
- **Honnête** : dire quand STD35 n'est pas la bonne solution (ex. une chaîne de 20 restos, quelqu'un qui veut tout faire lui-même gratuitement). Comparer les options sans trucage, STD35 compris.
- **STD35 cité 2 à 4 fois maximum** dans le texte (l'encadré fait le reste). Le prix s'écrit toujours « 35 € HT par mois » (ou « 35 € HT/mois »), avec les conditions exactes de `site.ts`.
- **Interdits** (le vérificateur les repère) : « Dans un monde où », « À l'ère du numérique », « De nos jours », « N'hésitez pas », « En conclusion », « Il est important de noter », « incontournable », « booster », « révolutionner », « véritable levier », « Que vous soyez… ou… », les tirets longs « — », plus de 2 points d'exclamation, les listes de 3 adjectifs, les questions rhétoriques en série, les phrases qui annoncent ce qu'on va dire.
- Pas d'emoji. Gras : 1 ou 2 fois par partie, sur l'info clé, pas sur des phrases entières.

Exemple d'ouverture :
- ✗ « Dans un monde de plus en plus numérique, avoir un site internet est devenu incontournable pour les restaurants. Mais combien cela coûte-t-il vraiment ? Découvrons-le ensemble. »
- ✓ « Un site internet de restaurant coûte entre 0 € (outil gratuit, fait soi-même) et plus de 3 000 € (agence), puis de 10 à 60 € par mois pour l'hébergement et le nom de domaine. Ce qui fait la différence : qui le crée, et qui le met à jour quand la carte change. »

## 4. Images

- **Couverture** (facultative mais recommandée) : décris la scène en anglais, en une ou deux phrases, liée au sujet (un comptoir de bistrot le matin, des mains qui écrivent l'ardoise du jour, un téléphone posé près d'une assiette, écran flou…). Le style commun (photo naturelle, aucun texte ni logo, pas de visage face caméra) est ajouté par le script :
  `npm run blog:couverture -- <adresse> "<scène>" --alt "<texte alternatif en français>"`
  Le script passe par Cloudflare Workers AI (FLUX.2, gratuit : secrets `CLOUDFLARE_AI_TOKEN` + `CLOUDFLARE_ACCOUNT_ID`), sinon Gemini (`GEMINI_API_KEY`, payant). Avec `--alt`, il remplit aussi `image` et `imageAlt` dans l'en-tête. Sans ces secrets dans ta session (cas d'une session Claude dans le cloud), lance plutôt l'Action « Couverture d'article » sur la branche de l'article :
  `gh workflow run blog-couverture.yml -f adresse=<adresse> -f scene="<scène>" -f alt="<texte>" -f branche=article/<adresse>` (ou `gh api repos/Pirate-Dev0/std35/actions/workflows/blog-couverture.yml/dispatches -f ref=main -f "inputs[adresse]=…" …`), puis `git pull` la branche.
  Regarde ensuite l'image (`public/blog/<adresse>/couverture.jpg`) : si elle contient du texte, un logo, des mains ou des visages déformés, ou ne colle pas au sujet, relance avec une autre scène (3 essais max, sinon pas de couverture : retire alors `image` et `imageAlt` de l'en-tête et supprime le fichier).
  Sortie 2 (aucun générateur configuré) : l'article part sans couverture, tu le dis dans la PR.
- **Images dans le texte** : seulement si elles aident (ex. à quoi ressemble une carte lisible sur téléphone). Captures de sites STD35 : les écrans de démo `/lp/screen-*.jpg` (café, sushi, burger, pizza), présentés comme « exemple de site STD35 », jamais comme le site d'un vrai client. Jamais d'image prise sur le web.

## 5. Vérifier

1. `npm run blog:verifier -- <adresse>` : **zéro ✖**. Chaque ⚠ est corrigé, ou justifié en une ligne dans la PR.
2. `npm run blog` : le build du blog passe (champs, dates, images).
3. Relecture finale, dans cet ordre :
   - Chaque chiffre a sa source en lien, et la source dit bien ça.
   - Rien de ce qui est dit sur STD35 ne sort de `site.ts`.
   - Lis le premier paragraphe seul : répond-il à la recherche ?
   - Cherche les phrases qu'on pourrait retirer sans rien perdre, et retire-les.
   - Le texte serait-il identique pour n'importe quelle agence ? Si oui, ajoute ce qui est propre au sujet (calcul, tableau, exemple local), pas des phrases sur STD35.

## 6. Ouvrir la PR

Dans l'Action GitHub « Écrire un article » (samedi matin ou bouton de l'admin), tu ne fais **ni branche, ni commit, ni PR** : écris seulement le corps de la PR (format ci-dessous) dans `work/pr-article.md`, l'Action vérifie, commite et ouvre la PR. Ailleurs (session avec Ethan) :

```bash
git switch -c article/<adresse>
git add content/blog/<adresse>.md public/blog/<adresse>/   # + l'article plus ancien si tu y as ajouté un lien
git commit -m "Article : <titre>"
git push -u origin article/<adresse>
gh pr create --base main --head article/<adresse> --title "Article : <titre>" --body-file <fichier>
```

Le corps de la PR (en français, court) :
- **Mot-clé** et **cible** ; **angle** en une phrase.
- **Pourquoi ce sujet** : ce que tu as vu dans les résultats Google (2 ou 3 lignes).
- **Sources** : la liste des liens utilisés.
- **Vérification** : résultat de `blog:verifier` (et la justification des ⚠ restants).
- **Couverture** : faite (avec quel modèle) / pas de clé / rejetée après 3 essais.
- **Article lié** : celui où tu as ajouté un lien, s'il y en a un.

Si `gh pr create` est refusé (cas des sessions Claude Code dans le cloud : pas d'accès GraphQL), passe par l'API REST :
`gh api repos/Pirate-Dev0/std35/pulls -f title='Article : <titre>' -f head='article/<adresse>' -f base='main' -F body=@<fichier>`.

Si `git push` ou `gh` échoue encore, laisse le travail commité sur la branche et dis exactement ce qui a bloqué.
