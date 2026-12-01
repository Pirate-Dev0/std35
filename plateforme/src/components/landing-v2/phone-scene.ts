/**
 * iPhone 3D du hero (three.js).
 * Le modèle (public/lp/phone.glb) est un iPhone 18 Pro Max ; son écran (mesh « Front_Screen »,
 * UV 0→1, image à l'endroit) reçoit la capture du site d'exemple choisi (public/lp/screen-*.jpg).
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Position du socle à l'écran, calculée par le composant (en px, relative au ciel). */
export type PhoneLayout = { px: number; py: number; k: number; gap: number };

type Options = {
  canvas: HTMLCanvasElement;
  sky: HTMLElement;
  shadow: HTMLElement | null;
  assets: string;
  keys: readonly string[];
  initial: string;
  getLayout: () => PhoneLayout | null;
  onReady: () => void;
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
    const t = loader.load(`${o.assets}/screen-${k}.jpg`);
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
    `${o.assets}/phone.glb`,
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

  // Changement d'exemple : un tour complet, l'écran change quand on voit le dos
  let spin = 0;
  let spinFrom = 0;
  let spinT = -1;
  let pending: string | null = null;
  function setVariant(k: string) {
    current = k;
    if (!screenMat) return;
    if (reduce) {
      screenMat.map = tex[k];
      return;
    }
    pending = k;
    spinFrom = spin;
    spinT = 0;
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
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!ready || !visible || document.hidden) return;
    const L = o.getLayout();
    if (!L) return;
    t += dt;
    const u = HV / H; // unités 3D par pixel
    const hp = 590 * L.k; // hauteur du téléphone en px
    const f = reduce ? 0 : Math.sin((t * 2 * Math.PI) / 5); // flottement, période 5 s
    const yc = L.py - L.gap - hp / 2 + f * 9;
    pivot.scale.setScalar((hp * u) / phoneHeight);
    pivot.position.set((L.px - W / 2) * u, -(yc - H / 2) * u, 0);

    if (spinT >= 0 && screenMat) {
      spinT += dt / 1.3;
      const p = ease(Math.min(spinT, 1));
      spin = spinFrom + p * Math.PI * 2;
      if (pending && p > 0.5) {
        screenMat.map = tex[pending];
        pending = null;
      }
      if (spinT >= 1) {
        spinT = -1;
        spin = 0;
      }
    }
    mx += (tx - mx) * 0.06;
    my += (ty - my) * 0.06;
    pivot.rotation.set(
      0.05 + my * 0.18 + (reduce ? 0 : Math.sin(t * 0.7) * 0.02),
      -0.32 + mx * 0.5 + (reduce ? 0 : Math.sin(t * 0.45) * 0.1) + spin,
      0.035,
    );
    // Ombre sur le socle : plus large quand le téléphone descend
    if (o.shadow) {
      o.shadow.style.scale = (0.82 + (0.18 * (1 + f)) / 2).toFixed(3);
      o.shadow.style.opacity = (0.65 + (0.35 * (1 + f)) / 2).toFixed(3);
    }
    renderer.render(scene, camera);
  });

  return {
    setVariant,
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
