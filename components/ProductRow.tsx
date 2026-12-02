"use client";
// One product: the real piece folded over a hook (rendered thread by thread offline, one picture per
// colourway), woven onto the canvas when it scrolls into view, re-woven over itself in another colourway on
// request, swinging when brushed, and inspectable through the pick glass.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { attachLoupe, inspect } from "@/lib/loupe";
import { Reveal, loadImage } from "@/lib/reveal";
import { addTask, kick, watchVisible, watchWidth } from "@/lib/ticker";
import { dprCap, drawShuttle, prefersReduced, setup } from "@/lib/weave";
import { HookIcon } from "./icons";

export type ProductKind = "jacquard" | "terry" | "napkin" | "mat" | "robe" | "patta";
export type Product = {
  kind: ProductKind;
  name: string;
  marathi: string;
  desc: string;
  specs: [string, string][];
  quote: string;
  label: string;
};

type Way = { id: string; name: string; swatch: [string, string] };
type Style = { id: string; name: string; file: string; ways: Way[] };
// each product comes in one or more styles, each with its own colourways (one rendered picture per colourway)
const STYLES: Record<ProductKind, Style[]> = {
  jacquard: [
    {
      id: "jacquard", name: "Jacquard", file: "jacquard", ways: [
        { id: "indigo", name: "Indigo and saffron", swatch: ["#2B3FA0", "#F2B23A"] },
        { id: "madder", name: "Red and yellow", swatch: ["#B3242C", "#F4C430"] },
        { id: "bottle", name: "Green and orange", swatch: ["#1D7A4A", "#F39A2A"] },
        { id: "plum", name: "Plum and pink", swatch: ["#7A2378", "#F29AC0"] },
      ],
    },
  ],
  terry: [
    {
      id: "solid", name: "Solid", file: "terry", ways: [
        { id: "pink", name: "Rose pink", swatch: ["#F09AAE", "#FBD9E0"] },
        { id: "mint", name: "Mint green", swatch: ["#6FCF9F", "#D3F0E2"] },
        { id: "butter", name: "Butter yellow", swatch: ["#F0D27A", "#FAEBC0"] },
        { id: "orchid", name: "Orchid", swatch: ["#E68AC8", "#F7D3EB"] },
        { id: "peach", name: "Peach", swatch: ["#F29A68", "#FAD6BF"] },
        { id: "sky", name: "Sky blue", swatch: ["#6FC8E0", "#CDEBF4"] },
      ],
    },
    {
      id: "jacquard", name: "Jacquard", file: "terry-jq", ways: [
        { id: "garland", name: "Red garland", swatch: ["#D8403C", "#ECD9B9"] },
        { id: "tulip", name: "Orange tulip", swatch: ["#EE7A3C", "#B8203A"] },
        { id: "chevron", name: "Magenta chevron", swatch: ["#D02E86", "#F4A0C0"] },
        { id: "zigzag", name: "Green zigzag", swatch: ["#6A9A2A", "#BDE08A"] },
        { id: "amber", name: "Amber chevron", swatch: ["#EE9A30", "#B8321C"] },
      ],
    },
  ],
  napkin: [
    {
      id: "plain", name: "Plain", file: "napkin-plain", ways: [
        { id: "pink", name: "Pink", swatch: ["#E8379A", "#FFFFFF"] },
        { id: "yellow", name: "Yellow", swatch: ["#F6B812", "#FFFFFF"] },
        { id: "sky", name: "Sky blue", swatch: ["#2FC0E8", "#FFFFFF"] },
        { id: "green", name: "Green", swatch: ["#3ED46A", "#FFFFFF"] },
        { id: "orange", name: "Orange", swatch: ["#F6844A", "#FFFFFF"] },
        { id: "maroon", name: "Maroon", swatch: ["#8A1838", "#FFFFFF"] },
      ],
    },
    {
      id: "square", name: "Square", file: "napkin-square", ways: [
        { id: "pink", name: "Pink", swatch: ["#EE3E98", "#C9357F"] },
        { id: "orange", name: "Orange", swatch: ["#F6864A", "#D4733F"] },
        { id: "green", name: "Green", swatch: ["#46D46E", "#3CB55E"] },
        { id: "yellow", name: "Yellow", swatch: ["#F8B41C", "#D59B18"] },
        { id: "blue", name: "Blue", swatch: ["#34B4EA", "#2C9AC9"] },
        { id: "slate", name: "Slate blue", swatch: ["#6F86B0", "#5F7397"] },
      ],
    },
    {
      id: "embroid", name: "Embroidered", file: "napkin-embroid", ways: [
        { id: "yellow", name: "Yellow", swatch: ["#F6B812", "#FAF8F0"] },
        { id: "peach", name: "Peach", swatch: ["#F8946A", "#FAF8F0"] },
        { id: "magenta", name: "Magenta", swatch: ["#E04AB8", "#FAF8F0"] },
        { id: "sky", name: "Sky blue", swatch: ["#3CC6EC", "#FAF8F0"] },
        { id: "coral", name: "Coral", swatch: ["#F05A6E", "#FAF8F0"] },
        { id: "green", name: "Green", swatch: ["#4ED87A", "#FAF8F0"] },
      ],
    },
  ],
  mat: [
    {
      id: "key", name: "Greek key", file: "mat", ways: [
        { id: "beige", name: "Beige", swatch: ["#CFAE8C", "#B8987A"] },
        { id: "white", name: "White", swatch: ["#F3F2EE", "#DCDAD3"] },
        { id: "blue", name: "Royal blue", swatch: ["#1F4FD0", "#1A43B0"] },
        { id: "brown", name: "Brown", swatch: ["#A8642E", "#8F5527"] },
        { id: "maroon", name: "Maroon", swatch: ["#7E1A2C", "#6B1625"] },
        { id: "charcoal", name: "Charcoal", swatch: ["#5A5C62", "#4C4E53"] },
      ],
    },
  ],
  robe: [{ id: "shawl", name: "Shawl collar", file: "robe", ways: [{ id: "white", name: "White", swatch: ["#F7F6F2", "#E4E2DC"] }] }],
  patta: [
    {
      id: "stripes", name: "All-over stripes", file: "patta", ways: [
        { id: "market", name: "Market brights", swatch: ["#D7262E", "#F4C21A"] },
        { id: "solapur", name: "Red and green", swatch: ["#E0242B", "#1D8A3C"] },
        { id: "sunset", name: "Sunset", swatch: ["#E8601C", "#7A2A8A"] },
        { id: "peacock", name: "Peacock", swatch: ["#1A8C9C", "#F2B418"] },
      ],
    },
    {
      id: "border", name: "Solid with border", file: "patta-band", ways: [
        { id: "maroon", name: "Maroon", swatch: ["#9A1A30", "#F08A1C"] },
        { id: "rust", name: "Rust", swatch: ["#B8481F", "#2F4D8A"] },
        { id: "royal", name: "Royal blue", swatch: ["#2440B0", "#E0242B"] },
        { id: "green", name: "Green", swatch: ["#1D5A3A", "#F08A1C"] },
      ],
    },
  ],
};
// picture size (px) of each product's renders: every colourway of a product shares one silhouette
const SIZE = { jacquard: [1000, 989], terry: [1000, 894], napkin: [1000, 894], mat: [1000, 894], robe: [1000, 1340], patta: [1000, 1016] } as const;
const src = (kind: ProductKind, s: number, i: number) => `/products/${STYLES[kind][s].file}-${STYLES[kind][s].ways[i].id}.webp`;

const M = 40; // margin for the shuttle to fly out either side
const STRIP = 26; // the shuttle flies in its own thin canvas, moved down row by row

export default function ProductRow({ p, flip }: { p: Product; flip?: boolean }) {
  const styles = STYLES[p.kind];
  const [style, setStyle] = useState(0);
  const [way, setWay] = useState(0);
  const ways = styles[style].ways;
  const stageRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<{ reweave: (url: string) => void } | null>(null);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const stageEl = stageRef.current!, swing = swingRef.current!, wrap = wrapRef.current!;
    const cv = clothRef.current!, fxCv = fxRef.current!;
    const reduce = prefersReduced();
    const [iw, ih] = SIZE[p.kind];
    const pics = new Map<string, Promise<HTMLImageElement>>();
    const get = (url: string) => {
      if (!pics.has(url)) pics.set(url, loadImage(url));
      return pics.get(url)!;
    };
    let cur = src(p.kind, 0, 0), pic: HTMLImageElement | null = null, dead = false;
    let st: { W: number; H: number; x: CanvasRenderingContext2D; fx: CanvasRenderingContext2D; weaver: Reveal; scale: number } | null = null;
    let started = reduce;
    const sw = { th: 0, om: 0 };

    function drawFx() {
      if (!st) return;
      const x = st.fx, w = st.weaver;
      x.clearRect(0, 0, st.W + 2 * M, STRIP);
      if (started && w.shuttleVisible) {
        drawShuttle(x, M + w.shuttleX, STRIP / 2, M + w.fromX, st.scale);
        fxCv.style.transform = `translate3d(0,${(w.shuttleY - STRIP / 2).toFixed(1)}px,0)`;
      }
    }

    /** sizes the canvases; only clears the cloth when the size actually changes */
    function size() {
      const dpr = dprCap(2);
      const W = Math.floor(Math.min(stageEl.clientWidth - 24, 420)), H = Math.round((W * ih) / iw);
      if (st && st.W === W && st.H === H) return false;
      wrap.style.width = W + "px";
      wrap.style.height = H + "px";
      const x = setup(cv, W, H, dpr);
      const fx = setup(fxCv, W + 2 * M, STRIP, dpr);
      fxCv.style.left = -M + "px";
      st = { W, H, x, fx, weaver: st?.weaver as Reveal, scale: Math.max(0.66, Math.min(1, (W / 470) * 1.05)) };
      return true;
    }

    function weave(im: HTMLImageElement, animate: boolean, fast: boolean) {
      size();
      if (!st) return;
      pic = im;
      inspect.delete(cv);
      st.weaver = new Reveal(im, st.x, st.W, st.H, {
        passes: fast ? 9 : 12, pass: fast ? 170 : 230, wait: fast ? 0 : 150, overshoot: 30, done: !animate,
      });
      if (st.weaver.done) inspect.set(cv, { img: im, w: st.W, h: st.H });
      drawFx();
      kick();
    }

    const task = (dt: number) => {
      let active = false;
      if (st?.weaver && started && !st.weaver.done) {
        st.weaver.step(dt);
        if (st.weaver.done && pic) inspect.set(cv, { img: pic, w: st.W, h: st.H });
        drawFx();
        active = true;
      }
      if (sw.th !== 0 || sw.om !== 0) {
        const t = dt / 1000;
        sw.om += (-26 * sw.th - 2.4 * sw.om) * t;
        sw.th = Math.max(-0.16, Math.min(0.16, sw.th + sw.om * t));
        if (Math.abs(sw.th) < 0.0004 && Math.abs(sw.om) < 0.0004) {
          sw.th = 0;
          sw.om = 0;
        }
        swing.style.transform = sw.th ? `rotate(${sw.th.toFixed(4)}rad)` : "";
        active = true;
      }
      return active;
    };

    // a quick brush sets it swinging; slow movement (reading through the pick glass) leaves it still
    let lx: number | null = null, lt = 0;
    const move = (e: PointerEvent) => {
      if (reduce) return;
      const now = performance.now();
      if (lx !== null) {
        const v = (e.clientX - lx) / Math.max(8, now - lt);
        if (Math.abs(v) > 0.45) {
          sw.om = Math.max(-1.8, Math.min(1.8, sw.om + (v - Math.sign(v) * 0.45) * 0.55));
          kick();
        }
      }
      lx = e.clientX;
      lt = now;
    };
    const leave = () => {
      lx = null;
    };
    const down = (e: PointerEvent) => {
      if (reduce || e.pointerType === "mouse") return;
      const r = swing.getBoundingClientRect();
      sw.om += (e.clientX < r.left + r.width / 2 ? 1 : -1) * 0.6;
      kick();
    };

    size();
    engine.current = {
      reweave(url: string) {
        cur = url;
        started = true;
        get(url).then((im) => {
          if (dead || cur !== url) return;
          weave(im, !reduce, true);
          if (!reduce) sw.om += 0.3;
          kick();
        });
      },
    };
    const removeTask = addTask(task);
    // fetch the first picture a little before the row arrives, and weave it once it is on screen
    const unnear = watchVisible(stageEl, (v) => {
      if (v)
        get(cur).then((im) => {
          if (!dead && !pic) weave(im, !reduce, false);
        });
    }, "600px", 0);
    const unwatch = watchVisible(stageEl, (v) => {
      if (v && !started) {
        started = true;
        kick();

      }
    }, "0px", 0.35);
    const unwidth = watchWidth(stageEl, () => {
      if (size() && pic) weave(pic, false, false);
    });
    const unloupe = attachLoupe(cv);
    // only fetch other colourways once someone reaches for the picker (each picture is ~300 KB)
    const info = stageEl.parentElement?.querySelector(".prod-info");
    let warmed = false;
    const warm = () => {
      if (warmed) return;
      warmed = true;
      STYLES[p.kind].forEach((st, s) => st.ways.forEach((_, i) => get(src(p.kind, s, i))));
    };
    info?.addEventListener("pointerenter", warm);
    info?.addEventListener("focusin", warm);
    info?.addEventListener("touchstart", warm, { passive: true });
    stageEl.addEventListener("pointermove", move);
    stageEl.addEventListener("pointerleave", leave);
    stageEl.addEventListener("pointerdown", down);
    return () => {
      dead = true;
      removeTask();
      unnear();
      unwatch();
      unwidth();
      unloupe();
      info?.removeEventListener("pointerenter", warm);
      info?.removeEventListener("focusin", warm);
      info?.removeEventListener("touchstart", warm);
      engine.current = null;
      stageEl.removeEventListener("pointermove", move);
      stageEl.removeEventListener("pointerleave", leave);
      stageEl.removeEventListener("pointerdown", down);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.kind]);

  // re-weave when a colourway is picked (not on first render)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    engine.current?.reweave(src(p.kind, style, way));
  }, [style, way, p.kind]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (way + d + ways.length) % ways.length;
    setWay(n);
    dots.current[n]?.focus();
  };

  const askQuote = () => {
    window.dispatchEvent(new CustomEvent("pt:quote", { detail: { product: p.quote } }));
  };

  return (
    <li className={`prod${flip ? " flip" : ""}`}>
      <div className="prod-stage" ref={stageRef}>
        <div className="prod-swing" ref={swingRef}>
          <div
            className="swatch-wrap"
            ref={wrapRef}
            style={{ aspectRatio: `${SIZE[p.kind][0]} / ${SIZE[p.kind][1]}` } as CSSProperties}
          >
            <div className={`hanger${p.kind === "robe" ? " no-rod" : ""}`} aria-hidden="true">
              <HookIcon />
              <div className="rod" />
            </div>
            <canvas className="swatch" ref={clothRef} role="img" aria-label={`${p.label}${styles.length > 1 ? `, ${styles[style].name.toLowerCase()}` : ""}, in ${ways[way].name.toLowerCase()}`} />
            <canvas className="swatch-fx" ref={fxRef} aria-hidden="true" />
          </div>
        </div>
      </div>
      <div className="prod-info">
        <h3>{p.name}</h3>
        <p className="prod-mr" lang="mr">{p.marathi}</p>
        <p className="prod-desc">{p.desc}</p>
        <dl className="specs">
          {p.specs.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        {styles.length > 1 && (
          <div className="styles" role="radiogroup" aria-label={`${p.name} style`}>
            {styles.map((st, i) => (
              <button
                key={st.id}
                type="button"
                role="radio"
                aria-checked={i === style}
                className="style-chip"
                onClick={() => {
                  if (i === style) return;
                  setStyle(i);
                  setWay(0);
                }}
              >
                {st.name}
              </button>
            ))}
          </div>
        )}
        <div className="ways">
          <p className="ways-label" id={`ways-${p.kind}`}>
            Colourway <b>{ways[way].name}</b>
          </p>
          <div className="ways-dots" role="radiogroup" aria-labelledby={`ways-${p.kind}`} onKeyDown={onKey}>
            {ways.map((w, i) => (
              <button
                key={w.id}
                ref={(el) => {
                  dots.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={i === way}
                aria-label={w.name}
                tabIndex={i === way ? 0 : -1}
                className="way"
                style={{ "--a": w.swatch[0], "--b": w.swatch[1] } as CSSProperties}
                onClick={() => setWay(i)}
              />
            ))}
          </div>
        </div>
        <a className="ask thread-link" href="#enquiry" onClick={askQuote}>
          Ask for a quote
        </a>
      </div>
    </li>
  );
}
