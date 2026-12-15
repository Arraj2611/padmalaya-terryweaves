"use client";
// Jacquard chaddars: one loom, every style. The first cloth appears as its design chart (squares in its own colours on
// a fine gold grid, as on point paper) and sharpens into the weave. Then the shuttle flies, and the loom weaves the
// same cloth into the next style, and the next, once through the range. Pointing at a style weaves it at once.
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { imgSrc, type Item } from "@/lib/catalogue";
import { countWord } from "@/lib/catalogue-overrides";
import { loadImage } from "@/lib/reveal";
import ItemCard from "../ItemCard";
import Pic from "../Pic";
import { reducedMotion, useUnveil } from "./useUnveil";
import { chartColour, chartPalette, isShadow, type RGB } from "@/lib/chart";

const CELLS = [24, 12, 6, 3]; // css px per chart square, coarse to fine
const GRID = [0.5, 0.4, 0.28, 0.14]; // strength of the gold grid at each step
const STEP = 0.17; // seconds each step holds

/** The cloth's flat colours, read from a small copy of the render. */
function palette(img: HTMLImageElement): RGB[] {
  const c = document.createElement("canvas");
  c.width = 240;
  c.height = Math.max(1, Math.round((240 * img.naturalHeight) / img.naturalWidth));
  const x = c.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(img, 0, 0, c.width, c.height);
  return chartPalette(x.getImageData(0, 0, c.width, c.height).data);
}

/** Draws the render as a design chart: each square one flat cloth colour (shadow squares left empty), gold grid over the cloth. */
function drawChart(ctx: CanvasRenderingContext2D, img: HTMLImageElement, pal: RGB[], W: number, H: number, cell: number, grid: number, d: number) {
  const cw = Math.max(1, Math.round(W / (cell * d))), ch = Math.max(1, Math.round(H / (cell * d)));
  const small = document.createElement("canvas");
  small.width = cw;
  small.height = ch;
  const s = small.getContext("2d", { willReadFrequently: true })!;
  s.imageSmoothingQuality = "high";
  s.drawImage(img, 0, 0, cw, ch);
  const data = s.getImageData(0, 0, cw, ch), px = data.data, seen = new Map<number, RGB>();
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 110) { px[i + 3] = 0; continue; }
    const key = ((px[i] >> 2) << 12) | ((px[i + 1] >> 2) << 6) | (px[i + 2] >> 2);
    let c = seen.get(key);
    if (!c) seen.set(key, (c = chartColour([px[i], px[i + 1], px[i + 2]], pal)));
    if (isShadow(c)) { px[i + 3] = 0; continue; }
    px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
  }
  s.putImageData(data, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, W, H);
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  const sx = W / cw, sy = H / ch;
  const lines = (every: number, alpha: number, width: number) => {
    ctx.strokeStyle = `rgba(221,184,102,${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = every; i < cw; i += every) {
      const x = Math.round(i * sx) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let j = every; j < ch; j += every) {
      const y = Math.round(j * sy) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  };
  lines(1, grid, Math.max(1, d * 0.6));
  lines(8, Math.min(1, grid * 1.6), Math.max(1, d)); // point paper's heavier rule every 8 squares
  ctx.restore();
}

const WEAVE = 1.35; // seconds to weave one cloth over another
const HOLD = 1.5; // seconds each cloth rests on the tour
const FELL = 0.15; // how much of the cloth shows as design chart ahead of the weaving
const PASSES = 11; // shuttle passes per cloth

export default function Loom({ items, sizes }: { items: readonly Item[]; sizes: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLImageElement>(null), nextRef = useRef<HTMLImageElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null), shuttleRef = useRef<HTMLSpanElement>(null);
  const [cur, setCur] = useState(0);
  const on = useRef(0), want = useRef(0), busy = useRef(false), tour = useRef(0), alive = useRef(true);

  const size = useCallback(() => {
    const el = ref.current!, cv = cvRef.current!, d = Math.min(devicePixelRatio || 1, 2);
    return { d, W: (cv.width = Math.round(el.clientWidth * d)), H: (cv.height = Math.round(el.clientHeight * d)), ctx: cv.getContext("2d")! };
  }, []);

  /** Weaves the style asked for over the one on the loom; if another is asked for meanwhile, weaves that next. */
  const weave = useCallback(async () => {
    if (busy.current || want.current === on.current) return;
    busy.current = true;
    const i = want.current, src = imgSrc(items[i].img, 960), base = baseRef.current!, next = nextRef.current!, cv = cvRef.current!, sh = shuttleRef.current!;
    setCur(i);
    const settle = () => {
      base.srcset = "";
      base.src = src;
      base.style.clipPath = next.style.clipPath = "";
      gsap.set([next, cv, sh], { display: "none" });
      on.current = i;
      busy.current = false;
    };
    try {
      const img = await loadImage(src);
      if (!alive.current) return;
      if (reducedMotion()) return settle(), void weave();
      const { ctx, W, H, d } = size();
      drawChart(ctx, img, palette(img), W, H, 9, 0.4, d);
      next.src = src;
      await next.decode().catch(() => {});
      if (!alive.current) return;
      const pc = (v: number) => `${(Math.min(1, Math.max(0, v)) * 100).toFixed(2)}%`, w = W / d, h = H / d, st = { p: 0 };
      const draw = () => {
        const y = st.p * (1 + FELL) - FELL, lead = y + FELL; // woven down to y, chart from y to lead, the old cloth below
        next.style.clipPath = `inset(0 0 ${pc(1 - y)} 0)`;
        cv.style.clipPath = `inset(${pc(y)} 0 ${pc(1 - lead)} 0)`;
        base.style.clipPath = `inset(${pc(lead)} 0 0 0)`;
        const t = (st.p * PASSES) % 2, x = t < 1 ? t : 2 - t;
        sh.style.transform = `translate3d(${(x * (w - 64)).toFixed(1)}px, ${(Math.min(1, Math.max(0.02, y)) * h - 7).toFixed(1)}px, 0) scaleX(${t < 1 ? 1 : -1})`;
      };
      draw();
      gsap.set([next, cv, sh], { display: "block", opacity: 1 });
      gsap.to(st, {
        p: 1, duration: WEAVE, ease: "sine.inOut", onUpdate: draw,
        onComplete() {
          settle();
          void weave();
        },
      });
    } catch {
      busy.current = false;
    }
  }, [items, size]);

  const stopTour = () => clearTimeout(tour.current);
  const ask = (i: number) => {
    stopTour();
    want.current = i;
    void weave();
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(tour.current);
    };
  }, []);

  useUnveil(ref, (el) => {
    const img = baseRef.current!, cv = cvRef.current!, sheen = el.querySelector<HTMLElement>(".cat-sheen")!;
    // once through the range, while the loom is on screen and nobody has picked a style or opened a sheet
    const step = () => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || document.documentElement.classList.contains("cat-lock")) return;
      if (want.current >= items.length - 1) return;
      want.current++;
      void weave();
      tour.current = window.setTimeout(step, (WEAVE + HOLD) * 1000);
    };
    return {
      hide() {
        gsap.set(img, { opacity: 0 });
      },
      play() {
        const go = () => {
          if (want.current !== 0) return void gsap.set(img, { opacity: 1 });
          const { ctx, W, H, d } = size(), pal = palette(img);
          busy.current = true;
          cv.style.clipPath = "";
          gsap.set(cv, { display: "block", opacity: 1 });
          drawChart(ctx, img, pal, W, H, CELLS[0], GRID[0], d);
          const end = CELLS.length * STEP, tl = gsap.timeline();
          CELLS.slice(1).forEach((c, i) => tl.call(() => drawChart(ctx, img, pal, W, H, c, GRID[i + 1], d), [], (i + 1) * STEP));
          tl.to(img, { opacity: 1, duration: 0.3, ease: "power1.out" }, end)
            .to(cv, { opacity: 0, duration: 0.3, ease: "power1.out" }, end)
            .call(() => {
              gsap.set(cv, { display: "none" });
              sheen.style.webkitMaskImage = sheen.style.maskImage = `url("${img.currentSrc || img.src}")`;
              sheen.classList.add("cat-shine");
              busy.current = false;
              if (want.current !== 0) void weave();
              else tour.current = window.setTimeout(step, HOLD * 1000);
            }, [], end + 0.32);
        };
        if (img.complete && img.naturalWidth) go();
        else {
          img.addEventListener("load", go, { once: true });
          img.addEventListener("error", () => gsap.set(img, { opacity: 1 }), { once: true });
        }
      },
    };
  });

  const first = items[0], it = items[cur];
  return (
    <div className="cat-split cat-split-chad">
      <div className="cat-loom-frame">
        <div ref={ref} className="cat-stage cat-loom" data-unveil="loom">
          <button type="button" data-open={it.id} aria-label={`Open ${it.name}`} onClick={stopTour}>
            <Pic imgRef={baseRef} base={first.img} w={first.w} h={first.h} alt={first.alt} sizes="(max-width: 900px) 90vw, 540px" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={nextRef} className="cat-loom-next" alt="" aria-hidden="true" />
          <canvas ref={cvRef} aria-hidden="true" />
          <span className="cat-sheen" aria-hidden="true" />
          <span ref={shuttleRef} className="cat-shuttle" aria-hidden="true" />
        </div>
        <p className="cat-loom-tag" aria-hidden="true"><span>On the loom</span>{it.name}</p>
      </div>
      <div>
        <div className="cat-copy">
          <h3 className="cat-sub cat-sub-top">One loom, {countWord(items.length)} {items.length > 1 ? "styles" : "style"}</h3>
          <p>
            Every Jacquard motif starts as a squared design chart, one square for each crossing of the threads. Change the
            chart, and the same loom weaves another cloth. Tap a style to see its threads and try it on another ground.
          </p>
        </div>
        <div className="cat-cards cat-chad-cards cat-loom-cards" id="cat-cards-jacquard">
          {items.map((s, i) => (
            <div key={s.id} className={i === cur ? "is-on" : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && ask(i)} onFocus={(e) => e.target.matches(":focus-visible") && ask(i)}
              onClick={stopTour}>
              <ItemCard it={s} sizes={sizes} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
