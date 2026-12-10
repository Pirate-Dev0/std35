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


def fichier_coins(photo: Path) -> Path:
    return photo.with_suffix(".ecran.json")


def charger_coins(photo: Path, coins: str | None) -> np.ndarray:
    if coins:
        return lire_coins(coins)
    f = fichier_coins(photo)
    if f.exists():
        return ordonner_coins(np.array(json.loads(f.read_text())["coins"]))
    img = cv2.imread(str(photo))
    pts = detecter_ecran(img)
    if pts is None:
        raise SystemExit(
            "Écran introuvable sur la photo. Lance « ecran » avec --coins, "
            "ou reprends la photo avec l'écran allumé en blanc et bien de face."
        )
    return pts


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
    fichier_coins(photo).write_text(json.dumps({"coins": pts.round(1).tolist()}, indent=2))
    verif = img.copy()
    cv2.polylines(verif, [pts.astype(np.int32)], True, (0, 0, 255), max(2, img.shape[1] // 400))
    for i, (x, y) in enumerate(pts):
        cv2.circle(verif, (int(x), int(y)), max(6, img.shape[1] // 150), (0, 0, 255), -1)
        cv2.putText(verif, "HG HD BD BG".split()[i], (int(x) + 12, int(y) - 12),
                    cv2.FONT_HERSHEY_SIMPLEX, img.shape[1] / 1400, (0, 0, 255), 2)
    sortie = photo.with_name(photo.stem + "-verif.jpg")
    cv2.imwrite(str(sortie), verif)
    l = np.linalg.norm(pts[1] - pts[0])
    h = np.linalg.norm(pts[3] - pts[0])
    print(f"Coins enregistrés dans {fichier_coins(photo)}")
    print(f"Vérifie le cadre rouge : {sortie}")
    print(f"Format de l'écran ≈ {l / h:.2f} (16:10 = 1,60 ; 16:9 = 1,78)")


# ---------------------------------------------------------------------------
# 2. Enregistrement du défilement
# ---------------------------------------------------------------------------

BOUTONS_COOKIES = [
    "Tout accepter", "Accepter tout", "Accepter", "J'accepte", "Autoriser tous les cookies",
    "Tout autoriser", "OK", "Accept all", "Accept", "Continuer sans accepter",
]


async def _enregistrer(url: str, sortie: Path, largeur: int, hauteur: int, duree: float,
                       pause_debut: float, pause_fin: float, cacher: str | None) -> None:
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
        distance = min(total, 900 * duree)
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
                pause_fin=0.8, cacher=None):
    asyncio.run(_enregistrer(url, Path(sortie), largeur, hauteur, duree, pause_debut, pause_fin, cacher))


def taille_ecran(pts: np.ndarray, largeur: int = 1440) -> tuple[int, int]:
    """Taille de fenêtre à filmer pour coller au format de l'écran de la photo."""
    l = (np.linalg.norm(pts[1] - pts[0]) + np.linalg.norm(pts[2] - pts[3])) / 2
    h = (np.linalg.norm(pts[3] - pts[0]) + np.linalg.norm(pts[2] - pts[1])) / 2
    hauteur = int(round(largeur * h / l / 2) * 2)
    return largeur, max(600, min(hauteur, 1200))


def cmd_enregistrer(args) -> None:
    largeur, hauteur = args.largeur, args.hauteur
    if args.photo and not args.hauteur_forcee:
        largeur, hauteur = taille_ecran(charger_coins(Path(args.photo), args.coins), args.largeur)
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

    def __init__(self, photo: np.ndarray, coins: np.ndarray, reflet: float):
        self.coins = coins
        self.reflet = reflet
        ph, pw = photo.shape[:2]
        centre = coins.mean(axis=0)
        larg_ecran = max(coins[:, 0]) - min(coins[:, 0])
        # L'écran occupe ~84 % de la largeur du reel (88 % en fin de zoom).
        self.echelle = (0.84 * LARGEUR) / larg_ecran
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

    def matrice(self, zoom: float) -> np.ndarray:
        e = self.echelle * zoom
        tx, ty = self.centre_cible - self.centre_ecran * e
        return np.array([[e, 0, tx], [0, e, ty]], np.float32)

    def rendre(self, ecran: np.ndarray, zoom: float) -> np.ndarray:
        ph, pw = self.photo.shape[:2]
        # 1. Incrustation de l'écran dans la photo, à la taille de la photo.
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
        ecran_f = ecran_reel.astype(np.float32) * (1 - self.reflet) + photo_reel.astype(np.float32) * self.reflet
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


def monter(photo_chemin: Path, avant: Path, apres: Path, sortie: Path, coins_txt: str | None,
           nom: str | None, fin: str | None, reflet: float, max_avant: float, max_apres: float) -> None:
    photo = cv2.imread(str(photo_chemin))
    if photo is None:
        raise SystemExit(f"Photo illisible : {photo_chemin}")
    coins = charger_coins(photo_chemin, coins_txt)
    scene = Scene(photo, coins, reflet)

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

    y_label = HAUTEUR * 0.52 - (scene.echelle * (max(coins[:, 1]) - min(coins[:, 1]))) / 2 - 150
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


def cmd_monter(args) -> None:
    monter(Path(args.photo), Path(args.avant), Path(args.apres), Path(args.sortie), args.coins,
           args.nom, args.fin, args.reflet, args.max_avant, args.max_apres)


def cmd_tout(args) -> None:
    photo = Path(args.photo)
    coins = charger_coins(photo, args.coins)
    largeur, hauteur = taille_ecran(coins, args.largeur)
    with tempfile.TemporaryDirectory() as tmp:
        av, ap = Path(tmp) / "avant.mp4", Path(tmp) / "apres.mp4"
        enregistrer(args.avant, av, largeur, hauteur, args.duree_avant, cacher=args.cacher)
        enregistrer(args.apres, ap, largeur, hauteur, args.duree_apres)
        monter(photo, av, ap, Path(args.sortie), args.coins, args.nom, args.fin, args.reflet,
               args.max_avant, args.max_apres)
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
    e.set_defaults(f=cmd_ecran)

    r = sp.add_parser("enregistrer", help="Filme le défilement d'une page")
    r.add_argument("--url", required=True)
    r.add_argument("--sortie", required=True)
    r.add_argument("--duree", type=float, default=6.0, help="durée du défilement en secondes")
    r.add_argument("--largeur", type=int, default=1440)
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
        q.add_argument("--reflet", type=float, default=0.06, help="part de la vitre d'origine (0 à 0,2)")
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
    t.add_argument("--largeur", type=int, default=1440)
    t.add_argument("--cacher")
    t.add_argument("--garder", action="store_true", help="garde aussi les deux vidéos d'écran")
    options_montage(t)
    t.set_defaults(f=cmd_tout)

    args = p.parse_args()
    args.f(args)


if __name__ == "__main__":
    main()
