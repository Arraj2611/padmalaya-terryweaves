"use client";
// The cover's still life: one render per product type, each linking to its chapter. The pieces drop in with the
// page (CSS) and drift slightly with a mouse pointer.
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ITEMS, PICS } from "@/lib/catalogue";
import Pic from "./Pic";
import { reducedMotion } from "./unveil/useUnveil";

const PIECES = [
  { cls: "s1", href: "#napkins", depth: 0.5, base: "fan", ...PICS.fan, label: "Napkins" },
  { cls: "s2", href: "#jacquard", depth: 0.35, base: "chaddars", ...PICS.chaddars, label: "Chaddars" },
  { cls: "s3", href: "#terry", depth: 0.9, base: "hero-stack", ...PICS["hero-stack"], label: "Terry Towels" },
  { cls: "s4", href: "#bouquets", depth: 1.2, base: "b-bright", w: ITEMS.bright.w, h: ITEMS.bright.h, alt: "A basket bouquet of rolled napkin roses", label: "Napkin Bouquets" },
  { cls: "s5", href: "#bath", depth: 1.05, base: "bath-set", w: ITEMS.sets.w, h: ITEMS.sets.h, alt: ITEMS.sets.alt, label: "Bath Linen" },
] as const;

export default function StillLife() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !matchMedia("(pointer: fine)").matches) return;
    const cover = el.closest("section") ?? el;
    const movers = [...el.querySelectorAll<HTMLElement>(".cat-piece")].map((p) => {
      const img = p.querySelector("img")!;
      return [gsap.quickTo(img, "x", { duration: 0.8, ease: "power3" }), gsap.quickTo(img, "y", { duration: 0.8, ease: "power3" }), Number(p.dataset.depth)] as const;
    });
    const move = (e: PointerEvent) => {
      const mx = e.clientX / innerWidth - 0.5, my = e.clientY / innerHeight - 0.5;
      for (const [fx, fy, d] of movers) {
        fx(-mx * 18 * d);
        fy(-my * 12 * d);
      }
    };
    cover.addEventListener("pointermove", move as EventListener);
    return () => cover.removeEventListener("pointermove", move as EventListener);
  }, []);
  return (
    <div ref={ref} className="cat-still" aria-label="Our range, laid out on the sample-room table">
      {PIECES.map((p) => (
        <a key={p.cls} className={`cat-piece ${p.cls}`} href={p.href} data-depth={p.depth}>
          <Pic base={p.base} w={p.w} h={p.h} alt={p.alt} sizes="(max-width: 760px) 45vw, 360px" priority={p.cls === "s3"} />
          <span>{p.label}</span>
        </a>
      ))}
    </div>
  );
}
