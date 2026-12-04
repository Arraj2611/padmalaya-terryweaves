"use client";
// Getting around: a selvedge rail of chapters on wide screens, a bottom dock of chapter pills on smaller ones,
// and the sample-slip count in both.
import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "@/lib/catalogue";
import { useCatalogue } from "./CatalogueProvider";

const SHORT: Record<string, string> = { bouquets: "Bouquets", jacquard: "Jacquard", patta: "Patta" };

export function SlipIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M9 9h6M9 13h6M9 17h4" />
    </svg>
  );
}

export default function ChapterNav() {
  const { slip, openSlip } = useCatalogue();
  const [active, setActive] = useState<string | null>(null);
  const [away, setAway] = useState(true);
  const [dark, setDark] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);
  const pills = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement, isCh = el.classList.contains("cat-ch");
          setAway(!isCh);
          if (isCh) {
            setActive(el.id);
            setDark(el.dataset.tone === "deep");
          }
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    document.querySelectorAll("#cover, .cat-ch, .cat-close, .site-footer").forEach((el) => io.observe(el));
    let lastY = scrollY;
    const scroll = () => {
      const y = scrollY;
      if (Math.abs(y - lastY) > 6) {
        setDockHidden(y > lastY && y > 400);
        lastY = y;
      }
    };
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      io.disconnect();
      removeEventListener("scroll", scroll);
    };
  }, []);

  useEffect(() => {
    pills.current?.querySelector<HTMLElement>(`[data-ch="${active}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  const count = slip.length;
  return (
    <>
      <nav className={`cat-rail${away ? " is-away" : ""}${dark ? " on-dark" : ""}`} aria-label="Chapters">
        <ol>
          {CHAPTERS.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`} aria-current={active === c.id ? "true" : undefined}>{c.title}</a>
            </li>
          ))}
        </ol>
      </nav>
      <button className="cat-slip-btn cat-slip-pill" type="button" onClick={openSlip} aria-label={`Open your sample slip, ${count} item${count === 1 ? "" : "s"}`}>
        <SlipIcon />
        Sample slip <i data-count>{count}</i>
      </button>
      <nav className={`cat-dock${dockHidden ? " is-hidden" : ""}`} aria-label="Chapters">
        <div className="cat-pills" ref={pills}>
          {CHAPTERS.map((c) => (
            <a key={c.id} href={`#${c.id}`} data-ch={c.id} aria-current={active === c.id ? "true" : undefined}>{SHORT[c.id] ?? c.title}</a>
          ))}
        </div>
        <button className="cat-slip-btn" type="button" onClick={openSlip} aria-label={`Open your sample slip, ${count} item${count === 1 ? "" : "s"}`}>
          <SlipIcon />
          <i data-count>{count}</i>
        </button>
      </nav>
    </>
  );
}
