#!/usr/bin/env python3
"""
Reels « avant / après » STD35.

Enregistre en vidéo le défilement de l'ancien site et du nouveau site d'un
resto, puis les incruste dans l'écran d'une vraie photo de PC et sort une
vidéo verticale 1080 × 1920 prête pour TikTok et Instagram.

Commandes :
  ecran       repère les 4 coins de l'écran sur la photo (à faire une fois)
  enregistrer filme le défilement d'une page web
  monter      fabrique le reel à partir de la photo et des deux vidéos
  tout        enregistre les deux sites puis monte le reel

Exemple :
  python3 scripts/reels/reel.py tout \
    --avant https://ancien-site-du-resto.fr \
    --apres https://apercu.std35-le-resto.pages.dev \
    --photo scripts/reels/pc.jpg \
    --nom "Le Resto" --sortie reels/le-resto.mp4
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import math
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ICI = Path(__file__).resolve().parent
POLICE = ICI / "polices" / "Anton.ttf"

LARGEUR, HAUTEUR = 1080, 1920
IPS = 30
BLEU = (31, 91, 255)  # bleu STD35 (#1F5BFF)
ROUGE = (232, 58, 48)
ENCRE = (20, 20, 20)


# ---------------------------------------------------------------------------
# Courbes
# ---------------------------------------------------------------------------

def ease_in_out(t: float) -> float:
    t = min(max(t, 0.0), 1.0)
    return 0.5 - 0.5 * math.cos(math.pi * t)


def ease_out_expo(t: float) -> float:
    t = min(max(t, 0.0), 1.0)
    return 1.0 if t >= 1 else 1 - 2 ** (-10 * t)


def ease_out_back(t: float) -> float:
    t = min(max(t, 0.0), 1.0)
    c1, c3 = 1.4, 2.4
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2


# ---------------------------------------------------------------------------
# 1. Repérage de l'écran sur la photo
# ---------------------------------------------------------------------------

def ordonner_coins(pts: np.ndarray) -> np.ndarray:
    """Renvoie les coins dans l'ordre haut-gauche, haut-droit, bas-droit, bas-gauche."""
    pts = np.asarray(pts, dtype=np.float32).reshape(4, 2)
    s = pts.sum(axis=1)
    d = np.diff(pts, axis=1).ravel()
    return np.array([pts[np.argmin(s)], pts[np.argmin(d)], pts[np.argmax(s)], pts[np.argmax(d)]], dtype=np.float32)


def detecter_ecran(photo: np.ndarray) -> np.ndarray | None:
    """Cherche le plus grand quadrilatère clair (écran allumé en blanc)."""
    gris = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY)
    gris = cv2.GaussianBlur(gris, (5, 5), 0)
    h, w = gris.shape
    meilleur, meilleure_aire = None, 0.0
    for seuil in (None, 230, 210, 190, 170):
        if seuil is None:
            _, masque = cv2.threshold(gris, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        else:
            _, masque = cv2.threshold(gris, seuil, 255, cv2.THRESH_BINARY)
        masque = cv2.morphologyEx(masque, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        contours, _ = cv2.findContours(masque, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        for c in contours:
            aire = cv2.contourArea(c)
            if aire < 0.03 * w * h or aire <= meilleure_aire:
                continue
            perimetre = cv2.arcLength(c, True)
            for eps in (0.01, 0.02, 0.03, 0.05):
                approx = cv2.approxPolyDP(c, eps * perimetre, True)
                if len(approx) == 4 and cv2.isContourConvex(approx):
                    meilleur, meilleure_aire = ordonner_coins(approx), aire
                    break
    return meilleur


def lire_coins(texte: str) -> np.ndarray:
    pts = [tuple(float(v) for v in p.split(",")) for p in texte.split()]
    if len(pts) != 4:
        raise SystemExit("--coins attend 4 points : \"x,y x,y x,y x,y\"")
    return ordonner_coins(np.array(pts))


class Ecran:
    """Position de l'écran sur la photo.

    coins : haut-gauche, haut-droit, bas-droit, bas-gauche.
    haut / bas : bords courbes (écran incurvé), de gauche à droite. Facultatifs.
    """

    def __init__(self, coins: np.ndarray, haut: np.ndarray | None = None, bas: np.ndarray | None = None):
        self.coins = ordonner_coins(coins)
        self.haut = None if haut is None else np.asarray(haut, np.float32)
        self.bas = None if bas is None else np.asarray(bas, np.float32)

    @property
    def courbe(self) -> bool:
        return self.haut is not None and self.bas is not None

    def contour(self) -> np.ndarray:
        if self.courbe:
            return np.vstack([self.haut, self.bas[::-1]])
        return self.coins

    def taille(self) -> tuple[float, float]:
        """Largeur et hauteur apparentes de l'écran, en pixels de la photo."""
        if self.courbe:
            l = (longueur(self.haut) + longueur(self.bas)) / 2
        else:
            c = self.coins
            l = (np.linalg.norm(c[1] - c[0]) + np.linalg.norm(c[2] - c[3])) / 2
        c = self.coins
        h = (np.linalg.norm(c[3] - c[0]) + np.linalg.norm(c[2] - c[1])) / 2
        return float(l), float(h)

    def en_json(self) -> dict:
        d = {"coins": self.coins.round(1).tolist()}
        if self.courbe:
            d["haut"] = self.haut.round(1).tolist()
            d["bas"] = self.bas.round(1).tolist()
        return d


def longueur(ligne: np.ndarray) -> float:
    return float(np.linalg.norm(np.diff(ligne, axis=0), axis=1).sum())


def reechantillonner(ligne: np.ndarray, n: int) -> np.ndarray:
    """n points répartis régulièrement le long d'une ligne brisée."""
    seg = np.linalg.norm(np.diff(ligne, axis=0), axis=1)
    cum = np.concatenate([[0], np.cumsum(seg)])
    t = np.linspace(0, cum[-1], n)
    return np.stack([np.interp(t, cum, ligne[:, 0]), np.interp(t, cum, ligne[:, 1])], axis=1).astype(np.float32)


def detecter_bords_courbes(img: np.ndarray, coins: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Suit les bords haut et bas d'un écran incurvé entre les 4 coins."""
    gris = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32), (5, 5), 0)
    hg, hd, bd, bg = coins
    hauteur = (np.linalg.norm(bg - hg) + np.linalg.norm(bd - hd)) / 2
    fenetre = int(max(20, 0.12 * hauteur))

    def suivre(a: np.ndarray, b: np.ndarray, sens: int) -> np.ndarray:
        xs = np.linspace(a[0], b[0], 80)[2:-2]
        pts = []
        for x in xs:
            y0 = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
            ya, yb = int(max(0, y0 - fenetre)), int(min(gris.shape[0] - 1, y0 + fenetre))
            col = gris[ya:yb, int(round(x))]
            d = np.diff(col) * sens  # haut : sombre → clair ; bas : clair → sombre
            if len(d) and d.max() > 8:
                pts.append((x, ya + int(np.argmax(d)) + 1))
        pts = np.array(pts, np.float64) if pts else np.zeros((0, 2))
        # Les coins comptent beaucoup : ils sont sûrs.
        ancre = np.array([a, b] * 6, np.float64)
        garde = np.ones(len(pts), bool)
        for _ in range(6):
            tous = np.vstack([pts[garde], ancre])
            poly = np.polyfit(tous[:, 0], tous[:, 1], 3)
            ecart = np.abs(np.polyval(poly, pts[:, 0]) - pts[:, 1]) if len(pts) else np.zeros(0)
            nouveau = ecart < max(3.0, 2.5 * np.median(ecart[garde]) if garde.any() else 3.0)
            if (nouveau == garde).all():
                break
            garde = nouveau
        xs = np.linspace(a[0], b[0], 32)
        return np.stack([xs, np.polyval(poly, xs)], axis=1).astype(np.float32)

    return suivre(hg, hd, 1), suivre(bg, bd, -1)


def fichier_coins(photo: Path) -> Path:
    return photo.with_suffix(".ecran.json")


def charger_ecran(photo: Path, coins: str | None) -> Ecran:
    if coins:
        return Ecran(lire_coins(coins))
    f = fichier_coins(photo)
    if f.exists():
        d = json.loads(f.read_text())
        return Ecran(np.array(d["coins"]), d.get("haut"), d.get("bas"))
    img = cv2.imread(str(photo))
    pts = detecter_ecran(img)
    if pts is None:
        raise SystemExit(
            "Écran introuvable sur la photo. Lance « ecran » avec --coins, "
            "ou reprends la photo avec l'écran allumé en blanc et bien de face."
        )
    return Ecran(pts)


def cmd_ecran(args) -> None:
    photo = Path(args.photo)
    img = cv2.imread(str(photo))
    if img is None:
        raise SystemExit(f"Photo illisible : {photo}")
    pts = lire_coins(args.coins) if args.coins else detecter_ecran(img)
    if pts is None:
        raise SystemExit(
            "Je n'ai pas trouvé l'écran. Donne les coins à la main avec --coins "
            "\"x,y x,y x,y x,y\" (ouvre la photo dans Aperçu pour lire les pixels)."
        )
    ecran = Ecran(pts)
    if args.courbe:
        ecran = Ecran(pts, *detecter_bords_courbes(img, ecran.coins))
    fichier_coins(photo).write_text(json.dumps(ecran.en_json(), indent=1))
    verif = img.copy()
    ep = max(2, img.shape[1] // 600)
    cv2.polylines(verif, [ecran.contour().astype(np.int32)], True, (0, 0, 255), ep)
    for i, (x, y) in enumerate(ecran.coins):
        cv2.circle(verif, (int(x), int(y)), max(5, img.shape[1] // 200), (0, 0, 255), -1)
        cv2.putText(verif, "HG HD BD BG".split()[i], (int(x) + 12, int(y) - 12),
                    cv2.FONT_HERSHEY_SIMPLEX, img.shape[1] / 1400, (0, 0, 255), 2)
    sortie = photo.with_name(photo.stem + "-verif.jpg")
    cv2.imwrite(str(sortie), verif)
    l, h = ecran.taille()
    print(f"Écran enregistré dans {fichier_coins(photo)}" + (" (bords courbes)" if ecran.courbe else ""))
    print(f"Vérifie le cadre rouge : {sortie}")
    print(f"Format de l'écran ≈ {l / h:.2f} (16:10 = 1,60 ; 16:9 = 1,78 ; 21:9 ≈ 2,37)")


# ---------------------------------------------------------------------------
# 2. Enregistrement du défilement
# ---------------------------------------------------------------------------

BOUTONS_COOKIES = [
    "Tout accepter", "Accepter tout", "Accepter", "J'accepte", "Autoriser tous les cookies",
    "Tout autoriser", "OK", "Accept all", "Accept", "Continuer sans accepter",
]


async def _enregistrer(url: str, sortie: Path, largeur: int, hauteur: int, duree: float,
                       pause_debut: float, pause_fin: float, cacher: str | None,
                       distance_max: float | None = None) -> None:
    from playwright.async_api import async_playwright

    async with async_playwright() as p:
        navigateur = await p.chromium.launch()
        page = await navigateur.new_page(viewport={"width": largeur, "height": hauteur},
                                         device_scale_factor=1, locale="fr-FR")
        try:
            await page.goto(url, wait_until="networkidle", timeout=45000)
        except Exception:
            await page.goto(url, wait_until="load", timeout=45000)
        await page.wait_for_timeout(800)

        # Bandeaux cookies : on essaie de cliquer, puis on masque ce qui reste.
        for texte in BOUTONS_COOKIES:
            bouton = page.get_by_role("button", name=texte, exact=True)
            try:
                if await bouton.count() and await bouton.first.is_visible():
                    await bouton.first.click(timeout=1500)
                    await page.wait_for_timeout(500)
                    break
            except Exception:
                pass
        css = "::-webkit-scrollbar{display:none!important}html{scrollbar-width:none!important}"
        if cacher:
            css += f"{cacher}{{display:none!important}}"
        await page.add_style_tag(content=css)
        await page.mouse.move(largeur / 2, hauteur / 2)
        await page.wait_for_timeout(400)

        cdp = await page.context.new_cdp_session(page)
        images: list[tuple[float, bytes]] = []

        async def on_frame(ev):
            images.append((ev["metadata"]["timestamp"], base64.b64decode(ev["data"])))
            try:
                await cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
            except Exception:
                pass

        cdp.on("Page.screencastFrame", lambda ev: asyncio.ensure_future(on_frame(ev)))
        await cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92,
                                                "maxWidth": largeur, "maxHeight": hauteur,
                                                "everyNthFrame": 1})
        await page.wait_for_timeout(int(pause_debut * 1000))

        # Défilement à la molette (marche aussi avec Lenis et les animations au scroll).
        total = await page.evaluate("Math.max(0, document.documentElement.scrollHeight - innerHeight)")
        distance = min(total, distance_max if distance_max else 900 * duree)
        # Progression calée sur l'horloge : la durée reste juste même si la machine rame.
        boucle = asyncio.get_running_loop()
        debut = boucle.time()
        fait = 0.0
        while True:
            k = (boucle.time() - debut) / duree
            cible = distance * ease_in_out(k)
            delta = cible - fait
            if delta > 0.5:
                await page.mouse.wheel(0, delta)
                fait = cible
            if k >= 1:
                break
            await asyncio.sleep(1 / 60)
        await page.wait_for_timeout(int(pause_fin * 1000))
        await cdp.send("Page.stopScreencast")
        await page.wait_for_timeout(200)
        await navigateur.close()

    if len(images) < 2:
        raise SystemExit(f"Aucune image capturée pour {url}")
    images.sort(key=lambda x: x[0])
    t0, t1 = images[0][0], images[-1][0]
    sortie.parent.mkdir(parents=True, exist_ok=True)
    ff = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
        "-s", f"{largeur}x{hauteur}", "-r", str(IPS), "-i", "-",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-pix_fmt", "yuv420p", str(sortie),
    ], stdin=subprocess.PIPE)
    j, derniere = 0, None
    for k in range(int((t1 - t0) * IPS) + 1):
        t = t0 + k / IPS
        while j + 1 < len(images) and images[j + 1][0] <= t:
            j += 1
            derniere = None
        if derniere is None:
            img = cv2.imdecode(np.frombuffer(images[j][1], np.uint8), cv2.IMREAD_COLOR)
            if img.shape[1] != largeur or img.shape[0] != hauteur:
                img = cv2.resize(img, (largeur, hauteur), interpolation=cv2.INTER_AREA)
            derniere = img
        ff.stdin.write(derniere.tobytes())
    ff.stdin.close()
    ff.wait()
    print(f"Enregistré : {sortie} ({t1 - t0:.1f} s)")


def enregistrer(url, sortie, largeur=1440, hauteur=900, duree=6.0, pause_debut=1.2,
                pause_fin=0.8, cacher=None, distance_max=None):
    asyncio.run(_enregistrer(url, Path(sortie), largeur, hauteur, duree, pause_debut, pause_fin, cacher,
                             distance_max))


def taille_ecran(ecran: Ecran, largeur: int | None = None) -> tuple[int, int]:
    """Taille de fenêtre à filmer pour coller au format de l'écran de la photo."""
    l, h = ecran.taille()
    ratio = l / h
    if largeur is None:
        # Écran ultra-large : fenêtre plus large pour garder une hauteur lisible.
        largeur = 1440 if ratio < 2 else 1720
    hauteur = int(round(largeur / ratio / 2) * 2)
    return largeur, max(600, min(hauteur, 1200))


def cmd_enregistrer(args) -> None:
    largeur, hauteur = args.largeur or 1440, args.hauteur
    if args.photo and not args.hauteur_forcee:
        largeur, hauteur = taille_ecran(charger_ecran(Path(args.photo), args.coins), args.largeur)
    enregistrer(args.url, args.sortie, largeur, hauteur, args.duree, cacher=args.cacher)


# ---------------------------------------------------------------------------
# 3. Montage
# ---------------------------------------------------------------------------

def lire_video(chemin: Path) -> list[np.ndarray]:
    cap = cv2.VideoCapture(str(chemin))
    images = []
    while True:
        ok, img = cap.read()
        if not ok:
            break
        images.append(img)
    cap.release()
    if not images:
        raise SystemExit(f"Vidéo illisible : {chemin}")
    return images


def police(taille: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(POLICE), taille)


def etiquette(texte: str, fond: tuple, taille: int = 92) -> Image.Image:
    f = police(taille)
    x0, y0, x1, y1 = f.getbbox(texte)
    marge_x, marge_y = int(taille * 0.45), int(taille * 0.22)
    img = Image.new("RGBA", (x1 - x0 + 2 * marge_x, y1 - y0 + 2 * marge_y), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius=int(taille * 0.18), fill=fond + (255,))
    d.text((marge_x - x0, marge_y - y0), texte, font=f, fill=(255, 255, 255, 255))
    return img


def texte_simple(texte: str, taille: int, couleur=(255, 255, 255)) -> Image.Image:
    f = police(taille)
    x0, y0, x1, y1 = f.getbbox(texte)
    img = Image.new("RGBA", (x1 - x0 + 8, y1 - y0 + 8), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((4 - x0, 4 - y0), texte, font=f, fill=couleur + (255,))
    return img


def coller(fond: np.ndarray, calque: Image.Image, cx: float, cy: float, echelle: float = 1.0,
           opacite: float = 1.0, angle: float = 0.0) -> None:
    """Colle un calque RGBA (centré en cx, cy) sur une image BGR."""
    if opacite <= 0.01 or echelle <= 0.01:
        return
    c = calque
    if echelle != 1.0:
        c = c.resize((max(1, int(c.width * echelle)), max(1, int(c.height * echelle))), Image.LANCZOS)
    if angle:
        c = c.rotate(angle, resample=Image.BICUBIC, expand=True)
    arr = np.asarray(c).astype(np.float32)
    h, w = arr.shape[:2]
    x, y = int(cx - w / 2), int(cy - h / 2)
    fx0, fy0, fx1, fy1 = max(0, x), max(0, y), min(fond.shape[1], x + w), min(fond.shape[0], y + h)
    if fx0 >= fx1 or fy0 >= fy1:
        return
    part = arr[fy0 - y:fy1 - y, fx0 - x:fx1 - x]
    a = part[..., 3:4] / 255.0 * opacite
    zone = fond[fy0:fy1, fx0:fx1].astype(np.float32)
    rgb = part[..., [2, 1, 0]]
    fond[fy0:fy1, fx0:fx1] = (zone * (1 - a) + rgb * a).astype(np.uint8)


class Scene:
    """La photo du PC cadrée en vertical, prête à recevoir une image d'écran."""

    def __init__(self, photo: np.ndarray, ecran: Ecran, reflet: float, luminosite: float = 1.0,
                 plein_cadre: bool = False):
        self.ecran = ecran
        self.coins = ecran.coins
        self.reflet = reflet
        self.luminosite = luminosite
        ph, pw = photo.shape[:2]
        contour = ecran.contour()
        centre = (contour.min(axis=0) + contour.max(axis=0)) / 2
        larg_ecran = contour[:, 0].max() - contour[:, 0].min()
        # L'écran occupe ~84 % de la largeur du reel (94 % pour un écran ultra-large),
        # un peu plus en fin de zoom.
        l, h = ecran.taille()
        self.echelle = ((0.94 if l / h > 2 else 0.84) * LARGEUR) / larg_ecran
        self.centre_cible = np.array([LARGEUR / 2, HAUTEUR * 0.52])
        self.centre_ecran = centre

        # Fond : la photo floutée et assombrie, en plein cadre.
        e_fond = max(LARGEUR / pw, HAUTEUR / ph) * 1.15
        grand = cv2.resize(photo, (int(pw * e_fond), int(ph * e_fond)), interpolation=cv2.INTER_AREA)
        gx = int(centre[0] * e_fond - LARGEUR / 2)
        gy = int(centre[1] * e_fond - HAUTEUR / 2)
        gx = min(max(0, gx), grand.shape[1] - LARGEUR)
        gy = min(max(0, gy), grand.shape[0] - HAUTEUR)
        fond = grand[gy:gy + HAUTEUR, gx:gx + LARGEUR]
        fond = cv2.GaussianBlur(fond, (0, 0), 38)
        self.fond = (fond.astype(np.float32) * 0.42).astype(np.uint8)

        self.photo = photo
        # Masque de bord doux autour de la photo nette.
        masque = np.zeros((ph, pw), np.float32)
        bord = int(min(pw, ph) * 0.06)
        masque[bord:-bord, bord:-bord] = 1.0
        self.masque_photo = cv2.GaussianBlur(masque, (0, 0), bord / 2)

        if plein_cadre:
            # La photo remplit tout le reel, comme un plan studio fixe.
            # On resserre au besoin pour que l'écran fasse au moins 86 % de la largeur.
            e = max(LARGEUR / pw, HAUTEUR / ph, 0.86 * LARGEUR / larg_ecran)
            tx = min(0.0, max(LARGEUR - pw * e, LARGEUR / 2 - centre[0] * e))
            ty = min(0.0, max(HAUTEUR - ph * e, HAUTEUR * 0.47 - centre[1] * e))
            self.echelle = e
            self.centre_cible = centre * e + np.array([tx, ty])
            self.masque_photo = np.ones((ph, pw), np.float32)
        self.maille = self._preparer_maillage() if ecran.courbe else None

    def _preparer_maillage(self, n: int = 48):
        """Écran incurvé : table de correspondance pixel de la photo → point de l'écran (u, v)."""
        ph, pw = self.photo.shape[:2]
        haut = reechantillonner(self.ecran.haut, n + 1)
        bas = reechantillonner(self.ecran.bas, n + 1)
        contour = self.ecran.contour()
        x0, y0 = np.floor(contour.min(axis=0)).astype(int) - 2
        x1, y1 = np.ceil(contour.max(axis=0)).astype(int) + 3
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(pw, x1), min(ph, y1)
        bw, bh = x1 - x0, y1 - y0
        mu = np.full((bh, bw), -1, np.float32)
        mv = np.full((bh, bw), -1, np.float32)
        decal = np.array([x0, y0], np.float32)
        for i in range(n):
            quad = (np.array([haut[i], haut[i + 1], bas[i + 1], bas[i]]) - decal).astype(np.float32)
            rect = np.array([[i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1]], np.float32)
            H = cv2.getPerspectiveTransform(quad, rect)
            m = np.zeros((bh, bw), np.uint8)
            q = np.round(quad * 16).astype(np.int32)
            cv2.fillPoly(m, [q], 1, shift=4)
            cv2.polylines(m, [q], True, 1, thickness=3, shift=4)
            ys, xs = np.where((m > 0) & (mu < 0))
            if not len(xs):
                continue
            uv = cv2.perspectiveTransform(np.stack([xs, ys], 1).astype(np.float32).reshape(-1, 1, 2), H).reshape(-1, 2)
            mu[ys, xs], mv[ys, xs] = uv[:, 0], uv[:, 1]
        mu, mv = np.clip(mu, 0, 1), np.clip(mv, 0, 1)
        # Masque anti-crénelé (rendu 4 fois plus grand puis réduit).
        s = 4
        grand = np.zeros((bh * s, bw * s), np.uint8)
        cv2.fillPoly(grand, [np.round((contour - decal) * s * 16).astype(np.int32)], 255, shift=4)
        masque = cv2.resize(grand, (bw, bh), interpolation=cv2.INTER_AREA).astype(np.float32)[..., None] / 255.0
        larg, haut_px = self.ecran.taille()
        return x0, y0, mu, mv, masque, (int(larg * 1.2), int(haut_px * 1.2))

    def _photo_avec_ecran(self, ecran: np.ndarray) -> np.ndarray:
        x0, y0, mu, mv, masque, taille = self.maille
        petit = cv2.resize(ecran, taille, interpolation=cv2.INTER_AREA)
        h, w = petit.shape[:2]
        zone = cv2.remap(petit, mu * (w - 1), mv * (h - 1), cv2.INTER_LINEAR).astype(np.float32)
        photo = self.photo.copy()
        bh, bw = mu.shape
        orig = photo[y0:y0 + bh, x0:x0 + bw].astype(np.float32)
        zone = zone * self.luminosite * (1 - self.reflet) + orig * self.reflet
        photo[y0:y0 + bh, x0:x0 + bw] = np.clip(orig * (1 - masque) + zone * masque, 0, 255).astype(np.uint8)
        return photo

    def matrice(self, zoom: float) -> np.ndarray:
        e = self.echelle * zoom
        tx, ty = self.centre_cible - self.centre_ecran * e
        return np.array([[e, 0, tx], [0, e, ty]], np.float32)

    def rendre(self, ecran: np.ndarray, zoom: float) -> np.ndarray:
        if self.maille is not None:
            M = self.matrice(zoom)
            interp = cv2.INTER_AREA if self.echelle * zoom < 1 else cv2.INTER_LINEAR
            photo_reel = cv2.warpAffine(self._photo_avec_ecran(ecran), M, (LARGEUR, HAUTEUR), flags=interp)
            masque_photo = cv2.warpAffine(self.masque_photo, M, (LARGEUR, HAUTEUR))[..., None]
            img = self.fond.astype(np.float32) * (1 - masque_photo) + photo_reel.astype(np.float32) * masque_photo
            return np.clip(img, 0, 255).astype(np.uint8)

        # Écran plat : on projette directement dans le cadre du reel.
        eh, ew = ecran.shape[:2]
        src = np.array([[0, 0], [ew, 0], [ew, eh], [0, eh]], np.float32)
        H = cv2.getPerspectiveTransform(src, self.coins)
        M = self.matrice(zoom)
        A = np.vstack([M, [0, 0, 1]])
        # On projette directement dans le cadre du reel (plus net qu'en deux étapes).
        H_reel = A @ H
        ecran_reel = cv2.warpPerspective(ecran, H_reel, (LARGEUR, HAUTEUR), flags=cv2.INTER_AREA
                                         if self.echelle * zoom < 1 else cv2.INTER_LINEAR)
        masque_ecran = cv2.warpPerspective(np.full((eh, ew), 255, np.uint8), H_reel, (LARGEUR, HAUTEUR),
                                           flags=cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255.0

        photo_reel = cv2.warpAffine(self.photo, M, (LARGEUR, HAUTEUR), flags=cv2.INTER_AREA
                                    if self.echelle * zoom < 1 else cv2.INTER_LINEAR)
        masque_photo = cv2.warpAffine(self.masque_photo, M, (LARGEUR, HAUTEUR))[..., None]

        img = self.fond.astype(np.float32)
        img = img * (1 - masque_photo) + photo_reel.astype(np.float32) * masque_photo
        # Léger reflet : on garde un peu de la vitre d'origine par-dessus le site.
        ecran_f = (ecran_reel.astype(np.float32) * self.luminosite * (1 - self.reflet)
                   + photo_reel.astype(np.float32) * self.reflet)
        img = img * (1 - masque_ecran) + ecran_f * masque_ecran
        return np.clip(img, 0, 255).astype(np.uint8)


def ajuster(images: list[np.ndarray], taille: tuple[int, int]) -> list[np.ndarray]:
    w, h = taille
    out = []
    for img in images:
        ih, iw = img.shape[:2]
        if (iw, ih) == (w, h):
            out.append(img)
            continue
        e = max(w / iw, h / ih)
        r = cv2.resize(img, (int(iw * e + 0.5), int(ih * e + 0.5)), interpolation=cv2.INTER_AREA)
        x, y = (r.shape[1] - w) // 2, 0
        out.append(r[y:y + h, x:x + w])
    return out


def reflet_auto(photo: np.ndarray, ecran: Ecran) -> float:
    """Garde un léger reflet seulement si l'écran était blanc sur la photo."""
    masque = np.zeros(photo.shape[:2], np.uint8)
    cv2.fillPoly(masque, [ecran.contour().astype(np.int32)], 255)
    gris = cv2.cvtColor(photo, cv2.COLOR_BGR2GRAY)[masque > 0]
    return 0.06 if gris.mean() > 190 and gris.std() < 30 else 0.0


def monter(photo_chemin: Path, avant: Path, apres: Path, sortie: Path, coins_txt: str | None,
           nom: str | None, fin: str | None, reflet: float | None, max_avant: float, max_apres: float,
           luminosite: float = 1.0) -> None:
    photo = cv2.imread(str(photo_chemin))
    if photo is None:
        raise SystemExit(f"Photo illisible : {photo_chemin}")
    ecran = charger_ecran(photo_chemin, coins_txt)
    if reflet is None:
        reflet = reflet_auto(photo, ecran)
    scene = Scene(photo, ecran, reflet, luminosite)
    contour = ecran.contour()

    v_avant = lire_video(avant)[: int(max_avant * IPS)]
    v_apres = lire_video(apres)[: int(max_apres * IPS)]
    taille = (v_apres[0].shape[1], v_apres[0].shape[0])
    v_avant = ajuster(v_avant, taille)

    lab_avant = etiquette("AVANT", ROUGE)
    lab_apres = etiquette("APRÈS", BLEU)
    lab_nom = texte_simple(nom.upper(), 64) if nom else None
    lab_fin = texte_simple(fin, 58) if fin else None
    lab_site = texte_simple("std35.com", 44, (235, 235, 235))

    trans = int(0.7 * IPS)
    tenue_fin = int(1.6 * IPS) if fin else int(0.6 * IPS)
    n_av, n_ap = len(v_avant), len(v_apres)
    total = n_av + trans + n_ap + tenue_fin

    y_label = HAUTEUR * 0.52 - (scene.echelle * (contour[:, 1].max() - contour[:, 1].min())) / 2 - 150
    y_label = max(220, y_label)
    y_nom = y_label - 120
    y_bas = HAUTEUR - 170

    sortie.parent.mkdir(parents=True, exist_ok=True)
    ff = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
        "-s", f"{LARGEUR}x{HAUTEUR}", "-r", str(IPS), "-i", "-",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", str(sortie),
    ], stdin=subprocess.PIPE)

    for i in range(total):
        t = i / IPS
        progression = i / max(1, total - 1)
        zoom = 1.0 + 0.05 * ease_in_out(progression)

        if i < n_av:
            ecran = v_avant[i]
            phase = "avant"
        elif i < n_av + trans:
            k = (i - n_av) / trans
            gauche = v_avant[-1]
            droite = v_apres[0]
            # Volet de gauche à droite avec une bande lumineuse.
            x = int(ease_out_expo(k) * (taille[0] + 80)) - 40
            ecran = gauche.copy()
            if x > 0:
                ecran[:, :min(x, taille[0])] = droite[:, :min(x, taille[0])]
            bande = slice(max(0, x - 30), max(0, min(taille[0], x + 30)))
            ecran[:, bande] = np.clip(ecran[:, bande].astype(np.int16) + 110, 0, 255).astype(np.uint8)
            phase = "transition"
        elif i < n_av + trans + n_ap:
            ecran = v_apres[i - n_av - trans]
            phase = "apres"
        else:
            ecran = v_apres[-1]
            phase = "fin"

        img = scene.rendre(ecran, zoom)

        # Étiquettes.
        if phase == "avant":
            k = ease_out_back(t / 0.45)
            coller(img, lab_avant, LARGEUR / 2, y_label, echelle=k, opacite=min(1, t / 0.2), angle=-3)
        elif phase == "transition":
            k = (i - n_av) / trans
            coller(img, lab_avant, LARGEUR / 2, y_label, echelle=1 - ease_out_expo(k * 2),
                   opacite=max(0, 1 - k * 2.5), angle=-3)
            if k > 0.35:
                k2 = (k - 0.35) / 0.65
                coller(img, lab_apres, LARGEUR / 2, y_label, echelle=ease_out_back(k2), angle=3)
        else:
            coller(img, lab_apres, LARGEUR / 2, y_label, angle=3)

        if lab_nom is not None:
            coller(img, lab_nom, LARGEUR / 2, y_nom, opacite=min(1, t / 0.4))
        if phase == "fin" and lab_fin is not None:
            k = (i - n_av - trans - n_ap) / max(1, tenue_fin)
            voile = ease_out_expo(k * 2) * 0.55
            img = (img.astype(np.float32) * (1 - voile)).astype(np.uint8)
            coller(img, lab_fin, LARGEUR / 2, HAUTEUR / 2, echelle=0.9 + 0.1 * ease_out_expo(k * 2),
                   opacite=min(1, k * 3))

        coller(img, lab_site, LARGEUR / 2, y_bas, opacite=0.9)
        ff.stdin.write(img.tobytes())

    ff.stdin.close()
    ff.wait()
    print(f"Reel prêt : {sortie} ({total / IPS:.1f} s, {LARGEUR}x{HAUTEUR})")


# ---------------------------------------------------------------------------
# 4. Reel « vitrine » : un seul site, plan fixe, carte de fin qui renvoie vers STD35
# ---------------------------------------------------------------------------

SERIF = ICI / "polices" / "InstrumentSerif-Regular.ttf"
SERIF_ITALIQUE = ICI / "polices" / "InstrumentSerif-Italic.ttf"
SANS = ICI / "polices" / "InstrumentSans.ttf"
CREME = (244, 239, 230)


def texte(t: str, chemin: Path, taille: int, couleur=(20, 20, 20), graisse: str | None = None) -> Image.Image:
    f = ImageFont.truetype(str(chemin), taille)
    if graisse:
        try:
            f.set_variation_by_name(graisse)
        except Exception:
            pass
    x0, y0, x1, y1 = f.getbbox(t)
    img = Image.new("RGBA", (x1 - x0 + 12, y1 - y0 + 12), (0, 0, 0, 0))
    ImageDraw.Draw(img).text((6 - x0, 6 - y0), t, font=f, fill=couleur + (255,))
    return img


def couleur_lisible(img: np.ndarray, y: float) -> tuple:
    """Encre ou blanc selon la clarté de la bande où sera posé le texte."""
    bande = img[int(max(0, y - 60)):int(y + 60), LARGEUR // 6: 5 * LARGEUR // 6]
    return (24, 22, 20) if cv2.cvtColor(bande, cv2.COLOR_BGR2GRAY).mean() > 140 else (250, 248, 244)


def vitrine(photo_chemin: Path, video: Path, sortie: Path, coins_txt: str | None, accroche: str | None,
            fin: str, sous: str | None, mention: str | None, reflet: float | None, luminosite: float,
            max_site: float) -> None:
    photo = cv2.imread(str(photo_chemin))
    if photo is None:
        raise SystemExit(f"Photo illisible : {photo_chemin}")
    ecran = charger_ecran(photo_chemin, coins_txt)
    if reflet is None:
        reflet = reflet_auto(photo, ecran)
    scene = Scene(photo, ecran, reflet, luminosite, plein_cadre=True)
    images = lire_video(video)[: int(max_site * IPS)]

    lignes = [l.strip() for l in fin.split("|") if l.strip()]
    cal_lignes = [texte(l, SERIF_ITALIQUE if i == len(lignes) - 1 and len(lignes) > 1 else SERIF, 104)
                  for i, l in enumerate(lignes)]
    cal_sous = texte(sous, SANS, 44, BLEU, "SemiBold") if sous else None
    cal_mention = texte(mention, SANS, 34, (90, 86, 80)) if mention else None

    y_accroche = HAUTEUR * 0.12
    cal_accroche = None
    if accroche:
        coul = couleur_lisible(scene.rendre(images[0], 1.0), y_accroche)
        cal_accroche = texte(accroche, SERIF, 72, coul)

    n_site = len(images)
    n_fin = int(2.6 * IPS)
    total = n_site + n_fin
    sortie.parent.mkdir(parents=True, exist_ok=True)

    ff = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
        "-s", f"{LARGEUR}x{HAUTEUR}", "-r", str(IPS), "-i", "-",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "17", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", str(sortie),
    ], stdin=subprocess.PIPE)

    derniere = None
    for i in range(total):
        t = i / IPS
        if i < n_site:
            zoom = 1.0 + 0.035 * ease_in_out(i / max(1, n_site - 1))
            img = scene.rendre(images[i], zoom)
            derniere = img
            if cal_accroche is not None and t < 2.8:
                entree = ease_out_expo(t / 0.6)
                sortie_k = 1 - ease_out_expo(max(0, t - 2.3) / 0.5)
                coller(img, cal_accroche, LARGEUR / 2, y_accroche + 24 * (1 - entree),
                       opacite=min(entree, sortie_k))
        else:
            k = (i - n_site) / IPS  # secondes depuis le début de la carte de fin
            img = derniere.copy()
            # Panneau crème qui monte depuis le bas.
            monte = ease_out_expo(k / 0.7)
            haut = int(HAUTEUR * (1 - monte))
            if haut < HAUTEUR:
                img[haut:] = CREME[::-1]
            centre = HAUTEUR * 0.46
            pas = 118
            y0 = centre - pas * (len(cal_lignes) - 1) / 2
            for j, cal in enumerate(cal_lignes):
                d = max(0.0, k - 0.25 - 0.1 * j)
                e = ease_out_expo(d / 0.6)
                coller(img, cal, LARGEUR / 2, y0 + j * pas + 40 * (1 - e), opacite=e)
            y = y0 + (len(cal_lignes) - 1) * pas + 150
            for j, cal in enumerate([c for c in (cal_sous, cal_mention) if c is not None]):
                d = max(0.0, k - 0.6 - 0.1 * j)
                e = ease_out_expo(d / 0.6)
                coller(img, cal, LARGEUR / 2, y + j * 64 + 24 * (1 - e), opacite=e)
        ff.stdin.write(img.tobytes())

    ff.stdin.close()
    ff.wait()
    print(f"Reel prêt : {sortie} ({total / IPS:.1f} s, {LARGEUR}x{HAUTEUR})")


def cmd_vitrine(args) -> None:
    photo = Path(args.photo)
    options = dict(coins_txt=args.coins, accroche=args.accroche, fin=args.fin, sous=args.sous,
                   mention=args.mention, reflet=args.reflet, luminosite=args.luminosite,
                   max_site=args.max_site)
    if args.video:
        vitrine(photo, Path(args.video), Path(args.sortie), **options)
        return
    if not args.site:
        raise SystemExit("Donne --site (adresse à filmer) ou --video (enregistrement déjà fait).")
    largeur, hauteur = taille_ecran(charger_ecran(photo, args.coins), args.largeur)
    with tempfile.TemporaryDirectory() as tmp:
        v = Path(tmp) / "site.mp4"
        enregistrer(args.site, v, largeur, hauteur, args.duree, pause_debut=0.9, pause_fin=0.5,
                    cacher=args.cacher, distance_max=args.distance)
        vitrine(photo, v, Path(args.sortie), **options)
        if args.garder:
            shutil.copy(v, Path(args.sortie).with_name(Path(args.sortie).stem + "-ecran.mp4"))


def cmd_monter(args) -> None:
    monter(Path(args.photo), Path(args.avant), Path(args.apres), Path(args.sortie), args.coins,
           args.nom, args.fin, args.reflet, args.max_avant, args.max_apres, args.luminosite)


def cmd_tout(args) -> None:
    photo = Path(args.photo)
    largeur, hauteur = taille_ecran(charger_ecran(photo, args.coins), args.largeur)
    with tempfile.TemporaryDirectory() as tmp:
        av, ap = Path(tmp) / "avant.mp4", Path(tmp) / "apres.mp4"
        enregistrer(args.avant, av, largeur, hauteur, args.duree_avant, cacher=args.cacher)
        enregistrer(args.apres, ap, largeur, hauteur, args.duree_apres)
        monter(photo, av, ap, Path(args.sortie), args.coins, args.nom, args.fin, args.reflet,
               args.max_avant, args.max_apres, args.luminosite)
        if args.garder:
            dossier = Path(args.sortie).with_suffix("")
            dossier.mkdir(parents=True, exist_ok=True)
            shutil.copy(av, dossier / "avant.mp4")
            shutil.copy(ap, dossier / "apres.mp4")


def main() -> None:
    if not shutil.which("ffmpeg"):
        raise SystemExit("ffmpeg est introuvable. Sur Mac : brew install ffmpeg")

    p = argparse.ArgumentParser(description="Reels avant / après STD35 sur la photo de ton PC.")
    sp = p.add_subparsers(dest="commande", required=True)

    e = sp.add_parser("ecran", help="Repère les coins de l'écran sur la photo")
    e.add_argument("--photo", required=True)
    e.add_argument("--coins", help="4 points \"x,y x,y x,y x,y\" si la détection automatique échoue")
    e.add_argument("--courbe", action="store_true", help="écran incurvé : suit les bords haut et bas")
    e.set_defaults(f=cmd_ecran)

    r = sp.add_parser("enregistrer", help="Filme le défilement d'une page")
    r.add_argument("--url", required=True)
    r.add_argument("--sortie", required=True)
    r.add_argument("--duree", type=float, default=6.0, help="durée du défilement en secondes")
    r.add_argument("--largeur", type=int, help="largeur de la fenêtre filmée (auto selon l'écran)")
    r.add_argument("--hauteur", type=int, default=900)
    r.add_argument("--photo", help="adapte le format de la fenêtre à l'écran de cette photo")
    r.add_argument("--coins")
    r.add_argument("--hauteur-forcee", action="store_true")
    r.add_argument("--cacher", help="sélecteurs CSS à masquer (bandeaux, pop-up…)")
    r.set_defaults(f=cmd_enregistrer)

    def options_montage(q):
        q.add_argument("--photo", required=True)
        q.add_argument("--sortie", required=True)
        q.add_argument("--coins")
        q.add_argument("--nom", help="nom du resto affiché en haut")
        q.add_argument("--fin", help="texte de fin, ex. \"Votre site en 7 jours\"")
        q.add_argument("--reflet", type=float, help="part de la vitre d'origine gardée (auto : 0,06 si écran blanc, sinon 0)")
        q.add_argument("--luminosite", type=float, default=1.0, help="luminosité du site à l'écran (0,9 pour une pièce sombre)")
        q.add_argument("--max-avant", type=float, default=6.0)
        q.add_argument("--max-apres", type=float, default=10.0)

    m = sp.add_parser("monter", help="Monte le reel à partir de deux vidéos déjà enregistrées")
    m.add_argument("--avant", required=True)
    m.add_argument("--apres", required=True)
    options_montage(m)
    m.set_defaults(f=cmd_monter)

    t = sp.add_parser("tout", help="Enregistre les deux sites et monte le reel")
    t.add_argument("--avant", required=True, help="adresse de l'ancien site")
    t.add_argument("--apres", required=True, help="adresse du nouveau site")
    t.add_argument("--duree-avant", type=float, default=4.5)
    t.add_argument("--duree-apres", type=float, default=7.5)
    t.add_argument("--largeur", type=int, help="largeur de la fenêtre filmée (auto selon l'écran)")
    t.add_argument("--cacher")
    t.add_argument("--garder", action="store_true", help="garde aussi les deux vidéos d'écran")
    options_montage(t)
    t.set_defaults(f=cmd_tout)

    v = sp.add_parser("vitrine", help="Un seul site sur la photo en plan fixe, puis une carte de fin STD35")
    v.add_argument("--photo", required=True)
    v.add_argument("--sortie", required=True)
    v.add_argument("--site", help="adresse du site à filmer")
    v.add_argument("--video", help="ou un enregistrement d'écran déjà fait")
    v.add_argument("--coins")
    v.add_argument("--duree", type=float, default=7.0, help="durée du défilement en secondes")
    v.add_argument("--max-site", type=float, default=9.0)
    v.add_argument("--distance", type=float, help="pixels à faire défiler au maximum (ex. jusqu'à la fin de l'animation)")
    v.add_argument("--largeur", type=int, help="largeur de la fenêtre filmée (auto selon l'écran)")
    v.add_argument("--cacher")
    v.add_argument("--accroche", help="texte en haut pendant les 2 premières secondes (facultatif)")
    v.add_argument("--fin", default="Votre resto mérite|un site comme ça.",
                   help="carte de fin, lignes séparées par |")
    v.add_argument("--sous", default="std35.com")
    v.add_argument("--mention", default="Création offerte · 35 € HT/mois")
    v.add_argument("--reflet", type=float)
    v.add_argument("--luminosite", type=float, default=1.0)
    v.add_argument("--garder", action="store_true")
    v.set_defaults(f=cmd_vitrine)

    args = p.parse_args()
    args.f(args)


if __name__ == "__main__":
    main()
