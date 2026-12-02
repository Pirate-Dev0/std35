/**
 * iPhone 3D du hero (three.js).
 * Le modèle (public/lp/phone.glb) est un iPhone 18 Pro Max ; son écran (mesh « Front_Screen »,
 * UV 0→1, image à l'endroit) reçoit la capture du site d'exemple choisi (public/lp/screen-*.jpg).
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Géométrie calculée par le composant (en px, relative au ciel) :
 * socle (px, py, k, gap) et position du téléphone en mode zoom (zx, zy = centre, zh = hauteur).
 */
export type PhoneLayout = { px: number; py: number; k: number; gap: number; zx: number; zy: number; zh: number };
export type PhoneMode = "socle" | "zoom";

type Options = {
  canvas: HTMLCanvasElement;
  sky: HTMLElement;
  shadow: HTMLElement | null;
  assets: string;
  keys: readonly string[];
  initial: string;
  getLayout: () => PhoneLayout | null;
  onReady: () => void;
  /** Appelé quand le fond doit se flouter (zoom) ou redevenir net (socle). */
  onMode: (mode: PhoneMode) => void;
};

/** Pose du téléphone à l'écran : centre (px), hauteur (px) et rotation (rad). */
type Pose = { x: number; y: number; h: number; rx: number; ry: number; rz: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), h: lerp(a.h, b.h, t),
  rx: lerp(a.rx, b.rx, t), ry: lerp(a.ry, b.ry, t), rz: lerp(a.rz, b.rz, t),
});
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeIn = (x: number) => x * x * x;
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
/** Arrivée avec un léger rebond (le téléphone « retombe » et se pose). */
const easeOutBack = (x: number) => {
  const c1 = 1.2;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function createPhoneScene(o: Options) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.9;
  const sun = new THREE.DirectionalLight(0xffe2d0, 2.2);
  sun.position.set(-1, 1.2, 1.4);
  const rim = new THREE.DirectionalLight(0xffc4dc, 1.6);
  rim.position.set(1.2, 0.4, -0.6);
  scene.add(sun, rim, new THREE.HemisphereLight(0xffeef5, 0xf3a9c6, 0.6));

  const FOV = 20;
  const D = 1.2;
  const HV = 2 * D * Math.tan(THREE.MathUtils.degToRad(FOV / 2)); // hauteur visible au plan z=0
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 10);
  camera.position.set(0, 0, D);

  const loader = new THREE.TextureLoader();
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const tex: Record<string, THREE.Texture> = {};
  for (const k of o.keys) {
    const t = loader.load(`${o.assets}/screen-${k}.jpg?v=${process.env.NEXT_PUBLIC_ASSETS_V ?? ""}`);
    t.flipY = false;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    tex[k] = t;
  }

  const pivot = new THREE.Group();
  scene.add(pivot);
  let phoneHeight = 0.1634;
  let screenMat: THREE.MeshBasicMaterial | null = null;
  let ready = false;
  let current = o.initial;

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(
    `${o.assets}/phone.glb?v=${process.env.NEXT_PUBLIC_ASSETS_V ?? ""}`,
    (g) => {
      const m = g.scene;
      const box = new THREE.Box3().setFromObject(m);
      phoneHeight = box.max.y - box.min.y;
      m.position.sub(box.getCenter(new THREE.Vector3()));
      m.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.name === "Front_Screen") {
          screenMat = new THREE.MeshBasicMaterial({ map: tex[current], toneMapped: false });
          obj.material = screenMat;
          // Reflets du verre par-dessus l'écran (additif : n'assombrit pas le site)
          const glass = new THREE.Mesh(
            obj.geometry,
            new THREE.MeshStandardMaterial({
              color: 0x000000, roughness: 0.08, metalness: 0, envMapIntensity: 0.35, transparent: true,
              blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
            }),
          );
          glass.renderOrder = 2;
          obj.add(glass);
        }
        // Dynamic Island au-dessus de l'écran (même plan → décalage de profondeur)
        if (/^Front_(Sensor|Cam)/.test(obj.name)) {
          obj.renderOrder = 3;
          const mat = obj.material as THREE.Material;
          mat.polygonOffset = true;
          mat.polygonOffsetFactor = -4;
          mat.polygonOffsetUnits = -4;
        }
      });
      pivot.add(m);
      ready = true;
      resize();
      o.onReady();
    },
    undefined,
    (err) => console.warn("iPhone 3D non chargé, téléphone de secours conservé", err),
  );

  let W = 1;
  let H = 1;
  function resize() {
    W = o.sky.clientWidth;
    H = o.sky.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(o.sky);

  /*
   * Enchaînement :
   *  socle  → changement d'exemple : un tour complet, l'écran change quand on voit le dos ;
   *           si le zoom est demandé, à la fin du tour : « toZoom ».
   *  toZoom → le téléphone quitte son socle en venant vers nous, s'envole hors du ciel,
   *           puis retombe tout droit, de face, au centre (fond flouté).
   *  zoom   → les flèches changent d'exemple : « swap » (il repart en haut, le suivant retombe).
   *  toSocle → il repart en haut puis retombe sur son socle.
   */
  type Mode = "socle" | "toZoom" | "zoom" | "swap" | "toSocle";
  let mode: Mode = "socle";
  let tm = 0; // temps écoulé dans la transition en cours
  let spin = 0;
  let spinT = -1;
  let pending: string | null = null; // écran à afficher au prochain moment caché
  let zoomAfterSpin = false;
  let queued: { k?: string; zoom?: boolean; exit?: boolean } | null = null;
  let from: Pose | null = null; // pose de départ de la transition

  function swapTexture() {
    if (pending && screenMat) {
      screenMat.map = tex[pending];
      pending = null;
    }
  }

  function setVariant(k: string, zoom: boolean) {
    current = k;
    if (!screenMat) return;
    if (reduce) {
      screenMat.map = tex[k];
      return;
    }
    if (mode === "zoom") {
      pending = k;
      mode = "swap";
      tm = 0;
      return;
    }
    if (mode !== "socle") {
      queued = { k, zoom };
      return;
    }
    pending = k;
    spinT = 0;
    zoomAfterSpin = zoom;
  }

  function exitZoom() {
    if (mode === "zoom") {
      mode = "toSocle";
      tm = 0;
    } else if (mode === "toZoom" || mode === "swap") {
      queued = { exit: true };
    } else {
      zoomAfterSpin = false;
    }
  }

  // Légère orientation vers la souris
  let mx = 0;
  let my = 0;
  let tx = 0;
  let ty = 0;
  const onMove = (e: PointerEvent) => {
    const r = o.sky.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5;
    ty = (e.clientY - r.top) / r.height - 0.5;
  };
  const onLeave = () => {
    tx = 0;
    ty = 0;
  };
  o.sky.addEventListener("pointermove", onMove);
  o.sky.addEventListener("pointerleave", onLeave);

  let visible = true;
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
  });
  io.observe(o.sky);

  const clock = new THREE.Clock();
  let t = 0;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!ready || !visible || document.hidden) return;
    const L = o.getLayout();
    if (!L) return;
    t += dt;
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    const f = reduce ? 0 : Math.sin((t * 2 * Math.PI) / 5); // flottement, période 5 s

    // Poses de référence
    const hs = 590 * L.k;
    const socle: Pose = {
      x: L.px,
      y: L.py - L.gap - hs / 2 + f * 9,
      h: hs,
      rx: 0.05 + my * 0.18 + (reduce ? 0 : Math.sin(t * 0.7) * 0.02),
      ry: -0.32 + mx * 0.5 + (reduce ? 0 : Math.sin(t * 0.45) * 0.1),
      rz: 0.035,
    };
    const zoom: Pose = { x: L.zx, y: L.zy + f * 5, h: L.zh, rx: my * 0.08, ry: mx * 0.22, rz: 0 };
    const above = (x: number, h: number): Pose => ({ x, y: -h * 0.75, h, rx: 0, ry: 0, rz: 0 });

    let pose: Pose = socle;
    let shadowOn = 1;

    if (mode === "socle") {
      if (spinT >= 0) {
        spinT += dt / 1.3;
        const p = easeInOut(Math.min(spinT, 1));
        spin = p * Math.PI * 2;
        if (p > 0.5) swapTexture();
        if (spinT >= 1) {
          spinT = -1;
          spin = 0;
          if (zoomAfterSpin) {
            zoomAfterSpin = false;
            mode = "toZoom";
            tm = 0;
            from = { ...socle };
          }
        }
      }
      pose = { ...socle, ry: socle.ry + spin };
    }

    if (mode === "toZoom" && from) {
      tm += dt;
      const lift: Pose = { x: from.x, y: from.y - 0.12 * H, h: from.h * 1.35, rx: 0, ry: 0, rz: 0 };
      const out: Pose = { ...above(lerp(from.x, L.zx, 0.5), lift.h * 1.1) };
      if (tm < 0.55) pose = mix(from, lift, easeInOut(tm / 0.55)); // vient vers nous en quittant le socle
      else if (tm < 1.0) pose = mix(lift, out, easeIn((tm - 0.55) / 0.45)); // s'envole vers le ciel
      else {
        if (tm - dt < 1.0) o.onMode("zoom"); // fond flouté pendant qu'il retombe
        pose = mix(above(L.zx, L.zh), zoom, easeOutBack(clamp01((tm - 1.0) / 0.9))); // retombe de face
      }
      shadowOn = 1 - clamp01(tm / 0.4);
      if (tm >= 1.9) mode = "zoom";
    } else if (mode === "zoom") {
      pose = zoom;
      shadowOn = 0;
    } else if (mode === "swap") {
      tm += dt;
      if (tm < 0.4) pose = mix(zoom, above(L.zx, L.zh), easeIn(tm / 0.4));
      else {
        swapTexture();
        pose = mix(above(L.zx, L.zh), zoom, easeOutBack(clamp01((tm - 0.4) / 0.85)));
      }
      shadowOn = 0;
      if (tm >= 1.25) mode = "zoom";
    } else if (mode === "toSocle") {
      tm += dt;
      if (tm < 0.4) pose = mix(zoom, above(L.zx, L.zh), easeIn(tm / 0.4));
      else {
        if (tm - dt < 0.4) o.onMode("socle");
        const p = easeOut(clamp01((tm - 0.4) / 1.0));
        pose = mix(above(L.px, hs), socle, p); // retombe sur son socle
        shadowOn = p;
      }
      if (tm >= 1.4) mode = "socle";
      if (tm < 0.4) shadowOn = 0;
    }

    // Demandes arrivées pendant une transition
    if (queued && (mode === "zoom" || mode === "socle")) {
      const q = queued;
      queued = null;
      if (q.exit) exitZoom();
      else if (q.k) setVariant(q.k, !!q.zoom);
    }

    // Pose → scène 3D
    const u = HV / H; // unités 3D par pixel
    pivot.scale.setScalar((pose.h * u) / phoneHeight);
    pivot.position.set((pose.x - W / 2) * u, -(pose.y - H / 2) * u, 0);
    pivot.rotation.set(pose.rx, pose.ry, pose.rz);

    // Ombre sur le socle : plus large quand le téléphone descend, absente quand il est parti
    if (o.shadow) {
      o.shadow.style.scale = (0.82 + (0.18 * (1 + f)) / 2).toFixed(3);
      o.shadow.style.opacity = ((0.65 + (0.35 * (1 + f)) / 2) * shadowOn).toFixed(3);
    }
    renderer.render(scene, camera);
  });

  return {
    setVariant,
    exitZoom,
    dispose() {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      io.disconnect();
      o.sky.removeEventListener("pointermove", onMove);
      o.sky.removeEventListener("pointerleave", onLeave);
      Object.values(tex).forEach((x) => x.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
