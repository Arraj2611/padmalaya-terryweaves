"use client";
// Patta chaddars: the picture arrives as weft bands sliding in from alternate sides, each led by a stripe colour.
import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import type { Item } from "@/lib/catalogue";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";

const COLOURS = ["#EC8204", "#C8386F", "#2E8B57", "#F0C405", "#2C6BC2", "#D0402F", "#7A2E8A", "#E0A21B", "#1F9AA8", "#C8386F"];
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

export default function Stripes({ item }: { item: Item }) {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const bands = [...el.querySelectorAll<HTMLElement>(".cat-sb")], bars = [...el.querySelectorAll<HTMLElement>(".cat-sb i")];
    return {
      hide() {
        bands.forEach((b, i) => gsap.set(b, { xPercent: i % 2 ? 112 : -112 }));
        gsap.set(bars, { opacity: 1 });
      },
      play() {
        gsap.timeline()
          .to(bands, { xPercent: 0, duration: 0.8, ease: "power3.out", stagger: 0.065 })
          .to(bars, { opacity: 0, duration: 0.5, stagger: 0.04 }, 0.6);
      },
    };
  });
  const n = COLOURS.length;
  return (
    <div ref={ref} className="cat-stage cat-stripes" data-unveil="stripes" role="img" aria-label={item.alt}>
      {COLOURS.map((c, i) => (
        <div key={i} className="cat-sb" style={{ "--t": pct(i / n), "--b": pct(1 - (i + 1) / n), "--c": c } as CSSProperties}>
          <Pic base={item.img} w={item.w} h={item.h} alt="" sizes="(max-width: 900px) 90vw, 560px" />
          <i style={i % 2 ? { left: 0 } : { right: 0 }} />
        </div>
      ))}
    </div>
  );
}
