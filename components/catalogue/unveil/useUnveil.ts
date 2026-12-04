"use client";
// Plays a chapter's unveiling once, the first time its stage scrolls into view. Content is always in the HTML:
// a stage is only hidden while it is still below the screen, and never under reduced motion.
import { useEffect, useRef, type RefObject } from "react";

export type Unveil = { hide(): void; play(): void };

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useUnveil<T extends HTMLElement>(ref: RefObject<T | null>, build: (el: T) => Unveil) {
  const buildRef = useRef(build);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion() || !("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < innerHeight) return; // already seen: leave it as it is
    const u = buildRef.current(el);
    u.hide();
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          u.play();
        }
      },
      { threshold: 0.28 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}
