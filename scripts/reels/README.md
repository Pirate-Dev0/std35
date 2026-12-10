# Reels « avant / après » sur la photo de ton PC

Le script filme le défilement de l'ancien site d'un resto, puis du nouveau, et les incruste dans l'écran d'une vraie photo de ton PC. Il sort une vidéo verticale 1080 × 1920, prête pour TikTok et Instagram, avec l'étiquette AVANT, un volet vers APRÈS, le nom du resto et std35.com.

## Installation (une fois, dans le Terminal du Mac)

```
brew install ffmpeg
pip3 install -r scripts/reels/requirements.txt
python3 -m playwright install chromium
```

## La photo du PC

- Écran **allumé en blanc** (une page blanche en plein écran), bien de face ou légèrement de biais.
- Pas de reflet de fenêtre en plein milieu de l'écran, l'écran entier dans la photo.
- Range-la dans `scripts/reels/pc.jpg`.

Repère l'écran une seule fois :

```
python3 scripts/reels/reel.py ecran --photo scripts/reels/pc.jpg
```

Ouvre `pc-verif.jpg` : le cadre rouge doit suivre exactement les bords de l'écran. Si ce n'est pas le cas, donne les 4 coins à la main (en pixels, dans n'importe quel ordre) :

```
python3 scripts/reels/reel.py ecran --photo scripts/reels/pc.jpg --coins "700,520 3300,600 3260,2050 740,2120"
```

**Écran incurvé** : ajoute `--courbe`, le script suit alors les bords haut et bas de l'écran au lieu de tracer des lignes droites :

```
python3 scripts/reels/reel.py ecran --photo scripts/reels/pc.jpg --coins "320,360 1419,442 1345,903 318,820" --courbe
```

L'écran n'a pas besoin d'être blanc avec `--coins` : il faut juste qu'il soit allumé et plus clair que ce qui l'entoure.

Les coins (et les bords courbes) sont gardés dans `pc.ecran.json`, tu n'as plus à y toucher.

## Faire un reel

```
python3 scripts/reels/reel.py tout \
  --avant https://ancien-site-du-resto.fr \
  --apres https://apercu.std35-le-resto.pages.dev \
  --photo scripts/reels/pc.jpg \
  --nom "Le Resto" \
  --fin "Votre site sur mesure" \
  --sortie reels/le-resto.mp4
```

Options utiles :
- `--duree-avant 4.5` et `--duree-apres 7.5` : durée du défilement de chaque site, en secondes.
- `--cacher ".cookie-banner, #popup"` : masque un bandeau ou une pop-up qui gêne sur l'ancien site (les boutons « Tout accepter » sont déjà cliqués tout seuls).
- `--garder` : garde aussi les deux vidéos d'écran, pour remonter le reel sans tout refilmer.
- `--luminosite 0.9` : baisse un peu la luminosité du site, pour une photo prise dans une pièce sombre.
- `--reflet 0.06` : part du reflet de la vitre d'origine gardée par-dessus le site (par défaut : 0,06 si l'écran était blanc sur la photo, sinon 0).

Remonter sans refilmer :

```
python3 scripts/reels/reel.py monter --avant reels/le-resto/avant.mp4 --apres reels/le-resto/apres.mp4 \
  --photo scripts/reels/pc.jpg --nom "Le Resto" --sortie reels/le-resto-v2.mp4
```

Le reel n'a pas de son : ajoute la musique tendance directement dans TikTok ou Instagram.

Police des étiquettes : Anton (licence SIL OFL, voir `polices/OFL-Anton.txt`).
