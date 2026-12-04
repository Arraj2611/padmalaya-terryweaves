"use client";
// Napkins: the fanned render opens like a hand fan, a conic mask sweeping out from its base; then the style cards settle.
import { useRef } from "react";
import gsap from "gsap";
import { PICS } from "@/lib/catalogue";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";

export default function Fan() {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const cards = [...(el.closest("section") ?? el).querySelectorAll<HTMLElement>(".cat-card")];
    return {
      hide() {
        el.classList.add("cat-masking");
        gsap.set(el, { "--a": "0deg" });
        gsap.set(cards, { y: 26, rotation: -5, opacity: 0, transformOrigin: "50% 100%" });
      },
      play() {
        gsap.timeline()
          .to(el, { "--a": "362deg", duration: 1.3, ease: "power2.inOut", onComplete: () => el.classList.remove("cat-masking") })
          .to(cards, { y: 0, rotation: 0, opacity: 1, duration: 0.6, ease: "power3.out", stagger: 0.07 }, 0.5);
      },
    };
  });
  return (
    <div ref={ref} className="cat-stage cat-fan" data-unveil="fan">
      <Pic base="fan" {...PICS.fan} sizes="(max-width: 900px) 90vw, 500px" />
    </div>
  );
}
