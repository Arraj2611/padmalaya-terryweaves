"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import LotusMark from "./LotusMark";

// absolute links, so they work from the catalogue page as well as the home page
const LINKS: [string, string][] = [
  ["/#range", "Products"],
  ["/catalogue", "Catalogue"],
  ["/#mill", "The mill"],
  ["/#process", "Ordering"],
];

export default function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);

  // a gold thread under the header grows as you read down the page
  useEffect(() => {
    const el = ref.current!;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      el.classList.toggle("scrolled", y > 8);
      el.style.setProperty("--progress", (max > 0 ? Math.min(1, y / max) : 0).toFixed(4));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", on, { passive: true });
    addEventListener("resize", on);
    return () => {
      removeEventListener("scroll", on);
      removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("keydown", key);
    document.documentElement.classList.add("menu-open");
    return () => {
      removeEventListener("keydown", key);
      document.documentElement.classList.remove("menu-open");
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header ref={ref} className={`site-header${open ? " open" : ""}`} id="top">
      <nav className="wrap nav" aria-label="Main">
        <a className="brand" href={path === "/" ? "#top" : "/"} aria-label={path === "/" ? "Padmalaya Terryweaves, back to top" : "Padmalaya Terryweaves, home"} onClick={close}>
          <LotusMark className="brand-mark" shineId="shine-head" />
          <span className="wordmark">
            <b>PADMALAYA</b>
            <small>TERRYWEAVES</small>
          </span>
        </a>
        <button
          className="menu-btn"
          type="button"
          aria-expanded={open}
          aria-controls="nav-links"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <span className="menu-icon" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        <ul className="nav-links" id="nav-links">
          {LINKS.map(([href, label], i) => (
            <li key={href} style={{ "--i": i } as CSSProperties}>
              <a className="thread-link" href={href} onClick={close} aria-current={path === href ? "page" : undefined}>
                {label}
              </a>
            </li>
          ))}
          <li style={{ "--i": LINKS.length } as CSSProperties}>
            <a className="btn" href="/#enquiry" onClick={close}>
              Get a quote
            </a>
          </li>
        </ul>
      </nav>
      <div className="progress-thread" aria-hidden="true" />
    </header>
  );
}
