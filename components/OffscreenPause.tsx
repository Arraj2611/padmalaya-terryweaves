"use client";
// Endless CSS and SVG animations keep the browser painting every frame even when they are scrolled out of
// sight. This pauses them while they are off screen.
import { useEffect } from "react";

const CSS_ANIMATED = ".ribbons, .loom";
const SMIL_ANIMATED = "svg.brand-mark, svg.sent-mark";

export default function OffscreenPause() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const el = e.target as HTMLElement;
        if (el instanceof SVGSVGElement) {
          if (e.isIntersecting) el.unpauseAnimations();
          else el.pauseAnimations();
        } else el.toggleAttribute("data-off", !e.isIntersecting);
      }
    }, { rootMargin: "100px" });
    const watched = new Set<Element>();
    const scan = () => {
      document.querySelectorAll(`${CSS_ANIMATED}, ${SMIL_ANIMATED}`).forEach((el) => {
        if (!watched.has(el)) {
          watched.add(el);
          io.observe(el);
        }
      });
    };
    scan();
    // the order form swaps in its "sent" mark later
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
  return null;
}
