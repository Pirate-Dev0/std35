"use client";

import { useEffect, useRef } from "react";
import { ReactTyped } from "react-typed";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Effet de traînées colorées qui suivent le curseur (canvas)                  */
/* Même physique que le composant d'origine, réécrite en TypeScript avec un    */
/* nettoyage propre (pas de double boucle en dev, arrêt au démontage).         */
/* -------------------------------------------------------------------------- */

const E = {
  friction: 0.5,
  trails: 80,
  size: 50,
  dampening: 0.025,
  tension: 0.99,
};

type Point = { x: number; y: number };
type TrailNode = Point & { vx: number; vy: number };

/** Oscillateur sinusoïdal : fait varier la teinte des traînées. */
class Oscillator {
  private phase: number;
  private readonly offset: number;
  private readonly frequency: number;
  private readonly amplitude: number;

  constructor(o: { phase?: number; offset?: number; frequency?: number; amplitude?: number }) {
    this.phase = o.phase ?? 0;
    this.offset = o.offset ?? 0;
    this.frequency = o.frequency ?? 0.001;
    this.amplitude = o.amplitude ?? 1;
  }

  update() {
    this.phase += this.frequency;
    return this.offset + Math.sin(this.phase) * this.amplitude;
  }
}

/** Une traînée : une chaîne de nœuds reliés par des ressorts. */
class Line {
  private readonly spring: number;
  private readonly friction: number;
  private readonly nodes: TrailNode[];

  constructor(spring: number, start: Point) {
    this.spring = spring + 0.1 * Math.random() - 0.05;
    this.friction = E.friction + 0.01 * Math.random() - 0.005;
    this.nodes = Array.from({ length: E.size }, () => ({ x: start.x, y: start.y, vx: 0, vy: 0 }));
  }

  update(target: Point) {
    let spring = this.spring;
    const head = this.nodes[0];
    head.vx += (target.x - head.x) * spring;
    head.vy += (target.y - head.y) * spring;

    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      if (i > 0) {
        const prev = this.nodes[i - 1];
        node.vx += (prev.x - node.x) * spring;
        node.vy += (prev.y - node.y) * spring;
        node.vx += prev.vx * E.dampening;
        node.vy += prev.vy * E.dampening;
      }
      node.vx *= this.friction;
      node.vy *= this.friction;
      node.x += node.vx;
      node.y += node.vy;
      spring *= E.tension;
    }
  }

  draw(ctx: CanvasRenderingContext2D) {
    const nodes = this.nodes;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);

    let i = 1;
    for (const last = nodes.length - 2; i < last; i++) {
      const a = nodes[i];
      const b = nodes[i + 1];
      ctx.quadraticCurveTo(a.x, a.y, 0.5 * (a.x + b.x), 0.5 * (a.y + b.y));
    }
    const a = nodes[i];
    const b = nodes[i + 1];
    ctx.quadraticCurveTo(a.x, a.y, b.x, b.y);
    ctx.stroke();
    ctx.closePath();
  }
}

/**
 * Lance l'effet sur un canvas. Retourne la fonction de nettoyage.
 * Ne fait rien si l'utilisateur a demandé à réduire les animations.
 */
function renderCanvas(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d");
  if (!ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }

  const hue = new Oscillator({
    phase: Math.random() * 2 * Math.PI,
    amplitude: 85,
    frequency: 0.0015,
    offset: 285,
  });
  const pos: Point = { x: 0, y: 0 };
  let lines: Line[] = [];
  let frame = 0;
  let visible = true;

  const resize = () => {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  };

  const draw = () => {
    frame = 0;
    if (!visible || lines.length === 0) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `hsla(${Math.round(hue.update())},100%,50%,0.025)`;
    ctx.lineWidth = 10;
    for (const line of lines) {
      line.update(pos);
      line.draw(ctx);
    }
    frame = requestAnimationFrame(draw);
  };

  const start = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  // Coordonnées relatives au canvas : l'effet reste aligné même après défilement.
  const moveTo = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    pos.x = clientX - rect.left;
    pos.y = clientY - rect.top;
    if (lines.length === 0) {
      lines = Array.from(
        { length: E.trails },
        (_, i) => new Line(0.45 + (i / E.trails) * 0.025, pos),
      );
    }
    start();
  };

  const onMouse = (e: MouseEvent) => moveTo(e.clientX, e.clientY);
  const onTouch = (e: TouchEvent) => {
    if (e.touches.length === 1) moveTo(e.touches[0].clientX, e.touches[0].clientY);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // Met l'animation en pause quand le hero n'est plus à l'écran.
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) start();
  });
  visibility.observe(canvas);

  document.addEventListener("mousemove", onMouse);
  // passive : on ne bloque jamais le défilement au doigt.
  document.addEventListener("touchstart", onTouch, { passive: true });
  document.addEventListener("touchmove", onTouch, { passive: true });
  resize();

  return () => {
    document.removeEventListener("mousemove", onMouse);
    document.removeEventListener("touchstart", onTouch);
    document.removeEventListener("touchmove", onTouch);
    resizeObserver.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
  };
}

/** Canvas prêt à l'emploi : monte et nettoie l'effet tout seul. */
function HeroCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return renderCanvas(ref.current);
  }, []);

  return <canvas ref={ref} aria-hidden className={cn("pointer-events-none", className)} />;
}

/* -------------------------------------------------------------------------- */
/* Machine à écrire                                                            */
/* -------------------------------------------------------------------------- */

interface TypeWriterProps {
  strings: readonly string[];
}

const TypeWriter = ({ strings }: TypeWriterProps) => {
  return (
    <ReactTyped
      loop
      typeSpeed={80}
      backSpeed={20}
      strings={[...strings]}
      smartBackspace
      backDelay={1000}
      loopCount={0}
      showCursor
      cursorChar="|"
    />
  );
};

/* -------------------------------------------------------------------------- */
/* Bordure brillante animée                                                    */
/* Styles du pseudo-élément dans globals.css (.shine-border), adaptés à        */
/* Tailwind 4.                                                                 */
/* -------------------------------------------------------------------------- */

type TColorProp = string | string[];

interface ShineBorderProps {
  borderRadius?: number;
  borderWidth?: number;
  duration?: number;
  color?: TColorProp;
  className?: string;
  children: React.ReactNode;
}

/**
 * @param borderRadius rayon de la bordure (px)
 * @param borderWidth épaisseur de la bordure (px)
 * @param duration durée d'un cycle de l'animation (s)
 * @param color une couleur ou une liste de couleurs
 */
function ShineBorder({
  borderRadius = 8,
  borderWidth = 1,
  duration = 14,
  color = "#000000",
  className,
  children,
}: ShineBorderProps) {
  return (
    <div
      style={
        {
          "--border-radius": `${borderRadius}px`,
          "--border-width": `${borderWidth}px`,
          "--shine-pulse-duration": `${duration}s`,
          "--background-radial-gradient": `radial-gradient(transparent,transparent, ${Array.isArray(color) ? color.join(",") : color},transparent,transparent)`,
        } as React.CSSProperties
      }
      className={cn(
        "shine-border relative grid place-items-center rounded-(--border-radius) bg-white p-3 text-black motion-safe:before:animate-shine-pulse dark:bg-black dark:text-white",
        className,
      )}
    >
      {children}
    </div>
  );
}

export { renderCanvas, HeroCanvas, TypeWriter, ShineBorder };

export default renderCanvas;
