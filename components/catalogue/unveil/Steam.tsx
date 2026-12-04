"use client";
// Bath linen: the white robe, mat and towels come up out of a soft steam haze that clears.
import { useRef } from "react";
import gsap from "gsap";
import { PICS } from "@/lib/catalogue";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";

const WISPS = [[6, 52], [40, 60], [24, 30], [58, 36]];
const SIZES = "(max-width: 900px) 90vw, 500px";

export default function Steam() {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const sharp = el.querySelector(".cat-sharp")!, soft = el.querySelector(".cat-soft")!;
    const wisps = [...el.querySelectorAll(".cat-wisp")];
    return {
      hide() {
        gsap.set(sharp, { opacity: 0 });
        gsap.set(soft, { opacity: 1 });
      },
      play() {
        gsap.timeline()
          .to(sharp, { opacity: 1, duration: 0.6, ease: "none" })
          .fromTo(wisps, { y: 30, scale: 0.8, opacity: 0 }, { y: -30, scale: 1.15, opacity: 0.9, duration: 0.9, ease: "sine.out", stagger: 0.14 }, 0)
          .to(soft, { opacity: 0, duration: 1.5, ease: "power2.out" }, 0.25)
          .to(wisps, { y: -140, opacity: 0, duration: 1.2, ease: "sine.in", stagger: 0.12 }, 0.9);
      },
    };
  });
  return (
    <div ref={ref} className="cat-stage cat-steam" data-unveil="steam">
      <Pic base="bath-white" {...PICS["bath-white"]} className="cat-sharp" sizes={SIZES} />
      <Pic base="bath-white-soft" {...PICS["bath-white-soft"]} className="cat-soft" sizes={SIZES} />
      {WISPS.map(([l, t]) => (
        <span key={l} className="cat-wisp" style={{ left: `${l}%`, top: `${t}%` }} />
      ))}
    </div>
  );
}
