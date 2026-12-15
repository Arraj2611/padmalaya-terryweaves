"use client";
// The design sheet: the large render with the pick glass, the live shade preview, sizes, and the quote buttons.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import gsap from "gsap";
import { imgSrc, largeSrc, mapSrc, shadeByName, type Item } from "@/lib/catalogue";
import { Dye } from "@/lib/dye";
import { attachLoupe, dockLoupe, dyeYarn, hideLoupe, inspect, setYarn } from "@/lib/loupe";
import { loadImage } from "@/lib/reveal";
import { SLIP_MAX, waSlipLink, type SlipLine } from "@/lib/slip";
import { useCatalogue, useCatalogueData, type SheetState } from "./CatalogueProvider";
import { reducedMotion } from "./unveil/useUnveil";

type Props = { state: SheetState | null; onShade(s: string | null): void; onStep(d: 1 | -1): void; onClose(): void };

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d={d} /></svg>
);

function Info({ it, shade, onShade, onClose, onAdd }: { it: Item; shade: string | null; onShade(s: string | null): void; onClose(): void; onAdd(l: SlipLine): boolean }) {
  const [sizes, setSizes] = useState<number[]>([]);
  const [last, setLast] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const { chapterOf, items } = useCatalogueData();
  const { slipRef, record } = useCatalogue();
  const list = chapterOf(it).items, idx = list.indexOf(it);
  const realName = it.realName ?? "As shown";
  const hex = shadeByName(it, shade)?.[1] ?? "";
  const line: SlipLine = {
    id: it.id, shade: it.shades ? (shade ?? realName) : "", hex, qty: "",
    sizes: [...sizes].sort((a, b) => a - b).map((i) => it.sizes![i].code),
  };
  const toggle = (i: number) => {
    setSizes((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
    setLast(i);
  };
  const read = last !== null && it.sizes
    ? [it.sizes[last].code, it.sizes[last].inch, it.sizes[last].cm, it.sizes[last].gsm].filter(Boolean).join(" · ")
    : it.sizes ? (it.kind === "terry" ? "Pick one or more sizes; each is woven to the GSM you need." : "Pick one or more sizes.") : it.sizesText;
  const [full, setFull] = useState(false);
  const add = () => {
    if (!onAdd(line)) return setFull(true);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };
  return (
    <div className="cat-sh-info">
      <div className="cat-sh-top">
        <span>{chapterOf(it).title}, {idx + 1} of {list.length}</span>
        <button className="cat-x" type="button" onClick={onClose} aria-label="Close"><Arrow d="M6 6l12 12M18 6L6 18" /></button>
      </div>
      <div>
        <h2 id="cat-sheet-title">{it.name}</h2>
        <p className="cat-pile">{it.pile}</p>
      </div>
      <p className="cat-desc">{it.desc}{it.note ? ` ${it.note}` : ""}</p>
      {it.shades && (
        <div className="cat-grp">
          <h3>Shade <span className="cat-shade-name">{shade ?? realName}<code>{hex || (it.realName ? it.real?.[0] : it.real?.join(" · "))}</code></span></h3>
          <div className="cat-shades" role="radiogroup" aria-label="Shade">
            <button className="cat-sw cat-sw-as-shown" type="button" role="radio" aria-checked={!shade} aria-label={realName} title={realName}
              onClick={() => onShade(null)} style={{ "--c1": it.real?.[0] ?? "#C9CDDE", "--c2": it.real?.[1] ?? "#E6E8F1" } as CSSProperties}><i /></button>
            {it.shades.map(([n, h]) => (
              <button key={n} className="cat-sw" type="button" role="radio" aria-checked={shade === n} aria-label={`${n}, ${h}`} title={`${n} ${h}`} data-name={n}
                onClick={() => onShade(n)} style={{ "--c": h } as CSSProperties}><i /></button>
            ))}
          </div>
        </div>
      )}
      {it.yarns && !it.shades && (
        <div className="cat-grp">
          <h3>Yarn colours</h3>
          <ul className="cat-yarns">{it.yarns.map(([n, h]) => <li key={h}><i style={{ background: h }} />{n}<code>{h}</code></li>)}</ul>
        </div>
      )}
      <div className="cat-grp">
        <h3>Sizes</h3>
        {it.sizes && (
          <div className="cat-sizes">
            {it.sizes.map((s, i) => (
              <button key={s.code} className="cat-sz" type="button" aria-pressed={sizes.includes(i)} onClick={() => toggle(i)}>{s.code}</button>
            ))}
          </div>
        )}
        <p className="cat-sz-read" aria-live="polite">{read}</p>
      </div>
      <div className="cat-sh-acts">
        <button className="btn" type="button" id="cat-sh-add" onClick={add}>{full ? "Your slip is full (30 lines)" : added ? "Added to your slip ✓" : "Add to sample slip"}</button>
        <a className="btn btn-quiet" href={waSlipLink([line], items, slipRef)} onClick={() => record([line])} target="_blank" rel="noopener">
          Ask on WhatsApp
        </a>
      </div>
      {(it.shades || it.yarns) && <p className="cat-sh-note">Colours on screen are a guide only.</p>}
    </div>
  );
}

/** A small picture of the cloth in the shade showing, for the slip. */
function snapshot(cv: HTMLCanvasElement): string {
  try {
    const c = document.createElement("canvas");
    c.width = 144;
    c.height = Math.max(1, Math.round((144 * cv.height) / cv.width));
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(cv, 0, 0, c.width, c.height);
    const url = c.toDataURL("image/webp", 0.8);
    return url.length < 16000 ? url : "";
  } catch {
    return "";
  }
}

export default function Sheet({ state, onShade, onStep, onClose }: Props) {
  const { slip, addLine } = useCatalogue();
  const { items: ITEMS, chapterOf } = useCatalogueData();
  const last = useRef<SheetState | null>(null);
  if (state) last.current = state;
  const cur = state ?? last.current;
  const it = cur ? ITEMS[cur.id] : null;
  const open = !!state;
  const panelRef = useRef<HTMLDivElement>(null), artRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLImageElement>(null), cvRef = useRef<HTMLCanvasElement>(null);
  const dyeRef = useRef<Dye | null>(null), loaded = useRef<string | null>(null), token = useRef(0);
  const [gl, setGl] = useState(false);
  const [ready, setReady] = useState<string | null>(null); // the item whose large picture has arrived
  const large = it && ready === it.id ? largeSrc(it) : it ? imgSrc(it.img, 960) : "";
  const dyed = !!(it?.shades && it.map && gl);
  const hex = it ? shadeByName(it, cur?.shade ?? null)?.[1] ?? null : null;

  useEffect(() => {
    dyeRef.current = Dye.create(cvRef.current!);
    setGl(!!dyeRef.current);
    return attachLoupe(artRef.current!, { touch: false }); // by touch: look mode, below
  }, []);

  // page behind: no scrolling; the pick glass reads the dyed canvas or the plain render
  useEffect(() => {
    document.documentElement.classList.toggle("cat-lock", open);
    if (!open) hideLoupe();
  }, [open]);
  useEffect(() => {
    const art = artRef.current!;
    if (open && it) inspect.set(art, { img: dyed ? cvRef.current! : baseRef.current!, w: art.clientWidth, h: art.clientHeight, yarn: !!it.yarn });
  }, [open, it, dyed, ready]);

  // Look mode, for touch: the lens fills the top of the sheet and the finger slides over the picture below it, so the
  // hand never covers what's being looked at. Back, or Done, returns to the design.
  const [look, setLook] = useState(false);
  const slotRef = useRef<HTMLDivElement>(null), markRef = useRef<HTMLSpanElement>(null), at = useRef<[number, number]>([0.5, 0.5]);
  const aim = (x: number, y: number) => {
    const c = (v: number) => Math.min(0.97, Math.max(0.03, v)), m = markRef.current;
    at.current = [c(x), c(y)];
    if (!m || !slotRef.current) return;
    m.style.left = `${at.current[0] * 100}%`;
    m.style.top = `${at.current[1] * 100}%`;
    dockLoupe(artRef.current!, slotRef.current, ...at.current, (w, h) => {
      m.style.width = `${w * 100}%`;
      m.style.height = `${h * 100}%`;
    });
  };
  const aimRef = useRef(aim);
  aimRef.current = aim;
  const pick = (p: { clientX: number; clientY: number }): [number, number] => {
    const r = artRef.current!.getBoundingClientRect();
    return [(p.clientX - r.left) / r.width, (p.clientY - r.top) / r.height];
  };
  const startLook = (x = 0.5, y = 0.5) => {
    at.current = [x, y];
    setLook(true);
    try {
      history.pushState(history.state, "", location.href);
    } catch {
      /* some embedded browsers refuse history changes */
    }
  };
  useEffect(() => {
    if (!look) return;
    const out = () => setLook(false), fit = () => {
      dyeRef.current?.resize();
      aimRef.current(...at.current);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      history.back();
    };
    const raf = requestAnimationFrame(fit);
    addEventListener("popstate", out);
    addEventListener("resize", fit);
    addEventListener("keydown", key, true);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("popstate", out);
      removeEventListener("resize", fit);
      removeEventListener("keydown", key, true);
      hideLoupe();
      requestAnimationFrame(() => dyeRef.current?.resize());
    };
  }, [look]);
  useEffect(() => {
    if (!open) setLook(false);
  }, [open]);
  useEffect(() => {
    if (look) aimRef.current(...at.current);
  }, [look, dyed, ready, it]);

  // the large picture replaces the first one when it arrives, and the cloth goes under the yarn glass
  useEffect(() => {
    if (!open || !it?.yarn) return setYarn(null);
    let gone = false;
    setYarn(null);
    Promise.all([loadImage(imgSrc(it.img, 960)), loadImage(mapSrc(it.map!)), loadImage(largeSrc(it))])
      .then(([img, map, fine]) => {
        if (gone) return;
        setReady(it.id);
        setYarn({ img, map, fine, L: it.L ?? [0.5], ...it.yarn! });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [open, it]);
  useEffect(() => dyeYarn(hex), [hex, ready]);

  // load a new render into the dye, or re-dye the one showing
  useEffect(() => {
    const dye = dyeRef.current;
    if (!open || !it || !dye || !it.shades || !it.map) return;
    const key = large;
    if (loaded.current === key) {
      dye.set(hex, !reducedMotion());
      return;
    }
    const my = ++token.current;
    Promise.all([loadImage(key), loadImage(mapSrc(it.map))])
      .then(([a, m]) => {
        if (my !== token.current) return;
        dye.load(a, m, hex);
        loaded.current = key;
      })
      .catch(() => setGl(false));
  }, [open, it, hex, large]);
  useEffect(() => {
    if (!open) loaded.current = null;
  }, [open]);

  // the card's picture flies into the sheet
  useLayoutEffect(() => {
    const img = state?.from?.querySelector("img");
    const panel = panelRef.current!, art = artRef.current!;
    if (!state || !img || reducedMotion()) return;
    panel.style.transition = "none";
    panel.style.transform = "none";
    panel.style.opacity = "1";
    const t = art.getBoundingClientRect(), f = img.getBoundingClientRect();
    panel.style.transform = "";
    panel.style.opacity = "";
    void panel.offsetWidth;
    panel.style.transition = "";
    const fl = img.cloneNode() as HTMLImageElement;
    fl.className = "cat-flyer";
    fl.removeAttribute("loading");
    Object.assign(fl.style, { left: `${f.left}px`, top: `${f.top}px`, width: `${f.width}px`, height: `${f.height}px`, objectFit: "contain" });
    document.body.appendChild(fl);
    art.style.opacity = "0";
    gsap.to(fl, {
      left: t.left, top: t.top, width: t.width, height: t.height, duration: 0.6, ease: "power3.inOut",
      onComplete() {
        art.style.opacity = "1";
        dyeRef.current?.resize();
        gsap.to(fl, { opacity: 0, duration: 0.18, onComplete: () => fl.remove() });
      },
    });
    return () => {
      art.style.opacity = "1";
      fl.remove();
    };
  }, [state?.opened]); // eslint-disable-line react-hooks/exhaustive-deps

  // keys: Esc closes, arrows step, Tab stays inside; focus starts on Close
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current!;
    const t = setTimeout(() => panel.querySelector<HTMLElement>(".cat-x")?.focus({ preventScroll: true }), 60);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
      else if (e.key === "Tab") {
        const f = [...panel.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]")].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    const resize = () => dyeRef.current?.resize();
    addEventListener("keydown", key);
    addEventListener("resize", resize);
    return () => {
      clearTimeout(t);
      removeEventListener("keydown", key);
      removeEventListener("resize", resize);
    };
  }, [open, onClose, onStep]);

  // swipe to the next design; drag the picture down to close
  const touch = useRef<[number, number]>([0, 0]);
  const start = (e: TouchEvent) => {
    touch.current = [e.touches[0].clientX, e.touches[0].clientY];
    if (look) aim(...pick(e.touches[0]));
  };
  const slide = (e: TouchEvent) => {
    if (look) aim(...pick(e.touches[0]));
  };
  const end = (e: TouchEvent) => {
    if (look) return;
    const dx = e.changedTouches[0].clientX - touch.current[0], dy = e.changedTouches[0].clientY - touch.current[1];
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) onStep(dx < 0 ? 1 : -1);
    else if (dy > 90 && dy > Math.abs(dx) * 1.4) onClose();
    else if (Math.hypot(dx, dy) < 10 && (e.target as Element).closest(".cat-art")) {
      e.preventDefault();
      startLook(...pick(e.changedTouches[0]));
    }
  };

  // add to the slip: the picture flies to the visible count, which then bumps
  const onAdd = (l: SlipLine) => {
    if (slip.length >= SLIP_MAX) return false;
    const thumb = l.hex && dyed ? snapshot(cvRef.current!) : "";
    addLine(thumb ? { ...l, thumb } : l);
    const counts = [...document.querySelectorAll<HTMLElement>("[data-count]")];
    const bump = () => counts.forEach((c) => {
      c.classList.remove("cat-bump");
      void c.offsetWidth;
      c.classList.add("cat-bump");
      setTimeout(() => c.classList.remove("cat-bump"), 300);
    });
    const target = counts.find((c) => c.offsetParent !== null), art = artRef.current!;
    if (!target || !it || reducedMotion()) return bump(), true;
    const f = art.getBoundingClientRect(), t = target.getBoundingClientRect();
    const fl = document.createElement("img");
    fl.src = thumb || imgSrc(it.img, 480);
    fl.alt = "";
    fl.className = "cat-flyer";
    Object.assign(fl.style, { left: `${f.left + f.width * 0.3}px`, top: `${f.top + f.height * 0.3}px`, width: `${f.width * 0.4}px`, zIndex: "80" });
    document.body.appendChild(fl);
    gsap.to(fl, { left: t.left, top: t.top, width: 22, opacity: 0.4, duration: 0.75, ease: "power2.in", onComplete: () => (fl.remove(), bump()) });
    return true;
  };

  const many = it ? chapterOf(it).items.length > 1 : false;
  return (
    <div id="cat-sheet" className={`cat-sheet${open ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-labelledby="cat-sheet-title" aria-hidden={!open} inert={!open}>
      <div className="cat-veil" onClick={onClose} />
      <div className={`cat-panel${look ? " is-looking" : ""}`} ref={panelRef}>
        <span className="cat-grab" aria-hidden="true" />
        <div className="cat-sh-stage" onTouchStart={start} onTouchMove={slide} onTouchEnd={end}>
          {look && it && (
            <div className="cat-look-top">
              <b>{it.name}</b>
              <button className="btn" type="button" onClick={() => history.back()}>Done</button>
            </div>
          )}
          {look && <div className="cat-look-slot" ref={slotRef} />}
          <div className="cat-art" ref={artRef} style={it ? ({ aspectRatio: `${it.w} / ${it.h}`, "--ar": it.w / it.h } as CSSProperties) : undefined}>
            {it && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="cat-base" ref={baseRef} src={large} alt={`${it.name}: ${it.desc}`} width={it.w} height={it.h}
                style={{ visibility: dyed ? "hidden" : "visible" }} />
            )}
            <canvas className="cat-dye" ref={cvRef} aria-hidden="true" style={{ display: dyed ? "block" : "none" }} />
            {look && <span className="cat-look-mark" ref={markRef} aria-hidden="true" />}
          </div>
          {look && <p className="cat-look-hint">Slide your finger over the cloth</p>}
          <div className="cat-sh-nav">
            <button className="cat-round" type="button" onClick={() => onStep(-1)} disabled={!many} aria-label="Previous design"><Arrow d="M15 5l-7 7 7 7" /></button>
            <button className="cat-look-btn" type="button" onClick={() => startLook()}><Arrow d="M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L21 21" /> See the weave</button>
            <button className="cat-round" type="button" onClick={() => onStep(1)} disabled={!many} aria-label="Next design"><Arrow d="M9 5l7 7-7 7" /></button>
          </div>
        </div>
        {it && cur && <Info key={it.id} it={it} shade={cur.shade} onShade={onShade} onClose={onClose} onAdd={onAdd} />}
      </div>
    </div>
  );
}
