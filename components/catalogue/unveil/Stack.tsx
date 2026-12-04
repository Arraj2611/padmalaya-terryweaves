"use client";
// Terry: Master's tower render builds up towel by towel, each towel a band of the same picture settling into place.
import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { PICS, type Item } from "@/lib/catalogue";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";

const TOWER = [0, 0.15, 0.2408, 0.3338, 0.4197, 0.4993, 0.5775, 0.6444, 0.7197, 0.793, 0.8662, 1];
const pct = (v: number) => `${(v * 100).toFixed(2)}%`;

export default function Stack({ items }: { items: readonly Item[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const bands = [...el.querySelectorAll<HTMLElement>(".cat-band")].reverse();
    const rows = [...el.parentElement!.querySelectorAll<HTMLElement>(".cat-ledger li")];
    return {
      hide() {
        gsap.set(bands, { y: -80, opacity: 0 });
        gsap.set(rows, { x: 18, opacity: 0 });
      },
      play() {
        gsap.timeline()
          .to(bands, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out", stagger: 0.075 })
          .fromTo(bands, { scaleY: 1.035, transformOrigin: "50% 100%" }, { scaleY: 1, duration: 0.35, ease: "power2.out", stagger: 0.075 }, 0.3)
          .to(rows, { x: 0, opacity: 1, duration: 0.45, ease: "power2.out", stagger: 0.045 }, 0.35);
      },
    };
  });
  return (
    <div className="cat-terry-stage">
      <div ref={ref} className="cat-stage cat-tower" data-unveil="stack" role="img" aria-label="Eleven folded terry towels stacked into a tower, each a different design">
        {TOWER.slice(0, -1).map((t, i) => (
          <div key={t} className="cat-band" style={{ "--t": pct(t), "--b": pct(1 - TOWER[i + 1]) } as CSSProperties}>
            <Pic base="tower" {...PICS.tower} sizes="(max-width: 760px) 52vw, 520px" />
          </div>
        ))}
      </div>
      <ol className="cat-ledger" aria-label="The eleven designs">
        {items.map((it) => (
          <li key={it.id}>
            <button type="button" data-open={it.id}><b>{it.name}</b><em>{it.pile}</em></button>
          </li>
        ))}
      </ol>
    </div>
  );
}
