"use client";
// Patta styles on the shop rail: each chaddar waits rolled up on a brass rail, then unrolls in turn from left to right
// and swings to rest, the way a shopkeeper shows them. Each row of the grid is one rail.
import { useRef, type CSSProperties } from "react";
import gsap from "gsap";
import type { Item } from "@/lib/catalogue";
import ItemCard from "../ItemCard";
import { useUnveil } from "./useUnveil";

function Hung({ it, sizes }: { it: Item; sizes: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const img = el.querySelector("img")!, roll = el.querySelector<HTMLElement>(".cat-roll")!, plate = el.querySelector<HTMLElement>(".cat-plate")!;
    const text = el.querySelectorAll<HTMLElement>(".cat-card b, .cat-card em, .cat-dots"), s = { p: 0 };
    // the cloth fills the picture from 4% (the fold over the rail) to 95% (the tassel ends)
    const draw = () => {
      const y = 0.06 + s.p * 0.94;
      img.style.clipPath = `inset(0 -10% ${((1 - y) * 100).toFixed(2)}% -10%)`;
      roll.style.transform = `translate3d(0, ${(y * img.offsetHeight - roll.offsetHeight / 2).toFixed(1)}px, 0) scaleY(${(1 - 0.62 * s.p).toFixed(3)})`;
    };
    return {
      hide() {
        plate.appendChild(roll); // rolls inside the plate, over the cloth
        gsap.set(roll, { display: "block" });
        gsap.set(text, { opacity: 0, y: 8 });
        draw();
      },
      play() {
        const row = el.parentElement!, delay = 0.12 + (0.75 * el.offsetLeft) / Math.max(1, row.clientWidth);
        gsap.timeline({ delay })
          .to(s, { p: 1, duration: 0.85, ease: "power2.in", onUpdate: draw })
          .to(roll, { opacity: 0, duration: 0.12 }, 0.78)
          .set(roll, { display: "none" })
          .fromTo(img, { rotate: 0, scaleY: 1.035 }, { scaleY: 1, duration: 0.7, ease: "elastic.out(1, .45)", transformOrigin: "50% 0%" }, 0.85)
          .fromTo(img, { rotate: 1.5 }, { rotate: 0, duration: 1.5, ease: "elastic.out(1.1, .3)", transformOrigin: "50% 0%", clearProps: "transform,clipPath" }, 0.85)
          .to(text, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", stagger: 0.06, clearProps: "opacity,transform" }, 0.7);
      },
    };
  });
  return (
    <div ref={ref} className="cat-hung" style={{ "--roll": it.real?.[0] ?? "#7F1831", "--roll2": it.real?.[1] ?? "#D4981F" } as CSSProperties}>
      <ItemCard it={it} sizes={sizes} />
      <span className="cat-roll" aria-hidden="true" />
    </div>
  );
}

export default function Rail({ items, sizes }: { items: readonly Item[]; sizes: string }) {
  return (
    <div className="cat-hangers" id="cat-cards-patta">
      {items.map((it) => <Hung key={it.id} it={it} sizes={sizes} />)}
    </div>
  );
}
