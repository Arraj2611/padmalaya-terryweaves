"use client";
// Napkin bouquets: a satin ribbon draws across and is tied in a bow, the bow unties, and the bouquets bloom up
// one after another with a glint of light across the cellophane.
import { useRef } from "react";
import gsap from "gsap";
import type { Item } from "@/lib/catalogue";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";

export default function Bloom({ items }: { items: readonly Item[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const ribbon = el.querySelector<SVGSVGElement>(".cat-ribbon")!;
    const path = el.querySelector<SVGPathElement>(".cat-rb")!;
    const bow = el.querySelector<SVGGElement>(".cat-bow")!;
    const loops = [...el.querySelectorAll<SVGPathElement>(".cat-loop")];
    const tails = [...el.querySelectorAll<SVGPathElement>(".cat-tail")];
    const bqs = [...el.querySelectorAll<HTMLElement>(".cat-bq")];
    const len = path.getTotalLength();
    return {
      hide() {
        gsap.set(ribbon, { visibility: "visible" });
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
        gsap.set(bow, { scale: 0, transformOrigin: "50% 50%", opacity: 1 });
        gsap.set(bqs, { y: 46, scale: 0.9, opacity: 0 });
      },
      play() {
        gsap.timeline()
          .to(path, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut" })
          .to(bow, { scale: 1, duration: 0.35, ease: "back.out(2)" }, "-=.15")
          .to(loops[0], { rotation: -50, x: -40, opacity: 0, duration: 0.45, ease: "power2.in" }, "+=.15")
          .to(loops[1], { rotation: 50, x: 40, opacity: 0, duration: 0.45, ease: "power2.in" }, "<")
          .to(tails, { y: 40, opacity: 0, duration: 0.45, ease: "power2.in" }, "<")
          .to(path, { opacity: 0, duration: 0.4 }, "<.1")
          .to(bow, { opacity: 0, duration: 0.2 }, "<")
          .to(bqs, {
            y: 0, scale: 1, opacity: 1, duration: 0.8, ease: "expo.out", stagger: 0.12,
            onComplete: () => bqs.forEach((b, i) => {
              // the glint is masked by the bouquet's own picture, already loaded by now
              const g = b.querySelector<HTMLElement>(".cat-glint"), src = b.querySelector("img")?.currentSrc;
              if (g && src) g.style.webkitMaskImage = g.style.maskImage = `url("${src}")`;
              setTimeout(() => b.classList.add("cat-shine"), i * 140);
            }),
          }, "-=.25")
          .set(ribbon, { visibility: "hidden" });
      },
    };
  });
  return (
    <div ref={ref} className="cat-stage cat-bq-stage" data-unveil="bloom">
      <svg className="cat-ribbon" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
        <path className="cat-rb" d="M-10 64 C 160 20, 330 108, 500 60 S 840 22, 1010 66" fill="none" stroke="#C8386F" strokeWidth="7" strokeLinecap="round" />
        <g className="cat-bow" transform="translate(500 60)">
          <path className="cat-loop" d="M0 0 C -40 -46, -92 -10, -58 16 C -40 30, -14 14, 0 0Z" fill="#D9467E" />
          <path className="cat-loop" d="M0 0 C 40 -46, 92 -10, 58 16 C 40 30, 14 14, 0 0Z" fill="#D9467E" />
          <path className="cat-tail" d="M-4 4 L -30 62 L -16 58 L -8 70 Z" fill="#B82E63" />
          <path className="cat-tail" d="M4 4 L 30 62 L 16 58 L 8 70 Z" fill="#B82E63" />
          <circle r="9" fill="#B82E63" />
        </g>
      </svg>
      <div className="cat-bq-row">
        {items.map((it) => (
          <button key={it.id} className="cat-bq" type="button" data-open={it.id}>
            <span className="cat-pic">
              <Pic base={it.img} w={it.w} h={it.h} alt={it.alt} sizes="(max-width: 760px) 45vw, 280px" />
              <span className="cat-glint" />
            </span>
            <b>{it.name}</b>
            <em>{it.pile}</em>
          </button>
        ))}
      </div>
    </div>
  );
}
