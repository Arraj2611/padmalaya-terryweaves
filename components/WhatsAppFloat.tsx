"use client";
// The floating WhatsApp button on phones. It steps aside over the enquiry form and the footer,
// where the same contacts are already on screen and it would only cover the fields.
import { useEffect, useRef } from "react";
import { WaIcon } from "./icons";
import { waLink } from "@/lib/site";

export default function WhatsAppFloat() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const targets = [document.getElementById("enquiry"), document.querySelector(".site-footer")].filter(Boolean) as Element[];
    if (!targets.length || !("IntersectionObserver" in window)) return;
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
        el.classList.toggle("away", seen.size > 0);
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, []);
  return (
    <a className="wa-float" ref={ref} href={waLink()} target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
      <WaIcon size={27} />
    </a>
  );
}
