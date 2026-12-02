import { useEffect, useRef, useState, type ReactNode } from "react";
import hero768 from "@/assets/navidad/hero-768.webp.asset.json";
import hero1536 from "@/assets/navidad/hero-1536.webp.asset.json";
import regalos768 from "@/assets/navidad/regalos-768.webp.asset.json";
import regalos1536 from "@/assets/navidad/regalos-1536.webp.asset.json";
import santa768 from "@/assets/navidad/santa-768.webp.asset.json";
import santa1536 from "@/assets/navidad/santa-1536.webp.asset.json";

const sets = {
  hero: [hero768.url, hero1536.url],
  regalos: [regalos768.url, regalos1536.url],
  santa: [santa768.url, santa1536.url],
} as const;

export const xmasImage = (name: keyof typeof sets) => ({
  src: sets[name][1],
  srcSet: `${sets[name][0]} 768w, ${sets[name][1]} 1536w`,
  width: 1536,
  height: 1024,
});

/** Decorative CSS snow; fewer flakes on small screens, disabled for reduced motion. */
export function Snowfall({ count = 36 }: { count?: number }) {
  const [flakes, setFlakes] = useState<{ l: number; d: number; t: number; s: number; o: number; g: boolean }[]>([]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = window.innerWidth < 768 ? Math.round(count / 2) : count;
    setFlakes(Array.from({ length: n }, (_, i) => ({ l: Math.random() * 100, d: Math.random() * -20, t: 10 + Math.random() * 14, s: 2 + Math.random() * 4, o: 0.3 + Math.random() * 0.6, g: i % 6 === 0 })));
  }, [count]);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {flakes.map((f, i) => (
        <span key={i} className={`snowflake ${f.g ? "bg-gold" : "bg-snow"}`} style={{ left: `${f.l}%`, width: f.s, height: f.s, opacity: f.o, animationDuration: `${f.t}s`, animationDelay: `${f.d}s` }} />
      ))}
    </div>
  );
}

/** Fades content in when it scrolls into view. */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return setShown(true);
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${shown ? "reveal-in" : ""} ${className}`}>{children}</div>;
}

export function GoldRule({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.3em] text-muted-foreground">
      <span className="h-px w-6 bg-gold" />{label}
    </p>
  );
}

import cRemeras from "@/assets/navidad/cat-remeras.webp.asset.json";
import cPantalones from "@/assets/navidad/cat-pantalones.webp.asset.json";
import cBermudas from "@/assets/navidad/cat-bermudas.webp.asset.json";
import cConjuntos from "@/assets/navidad/cat-conjuntos.webp.asset.json";
import cCalzados from "@/assets/navidad/cat-calzados.webp.asset.json";
import cAccesorios from "@/assets/navidad/cat-accesorios.webp.asset.json";
import cFemenina from "@/assets/navidad/cat-femenina.webp.asset.json";

/** Presentation-only cover photos chosen by category slug keywords; never stored on category records. */
const covers: [RegExp, string][] = [
  [/conjunto/, cConjuntos.url],
  [/femenin|mujer/, cFemenina.url],
  [/bermuda|short/, cBermudas.url],
  [/pantal|jean/, cPantalones.url],
  [/calzado|tenis|zapat/, cCalzados.url],
  [/accesor|bone|gorra/, cAccesorios.url],
  [/oferta|novedad/, regalos768.url],
  [/camiset|remera/, cRemeras.url],
];
export function categoryCover(slug: string) {
  return covers.find(([re]) => re.test(slug))?.[1] ?? hero768.url;
}
