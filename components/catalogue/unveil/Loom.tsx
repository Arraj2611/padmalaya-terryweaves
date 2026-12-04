"use client";
// Jacquard chaddars: the cloth first appears as its Jacquard design chart (squares in its own colours on a fine
// gold grid, as on point paper), sharpens in quick steps into the woven cloth, then a gold sheen passes over it.
import { useRef } from "react";
import gsap from "gsap";
import type { Item } from "@/lib/catalogue";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";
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

export default function Loom({ item }: { item: Item }) {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const img = el.querySelector("img")!, cv = el.querySelector("canvas")!, sheen = el.querySelector<HTMLElement>(".cat-sheen")!;
    return {
      hide() {
        gsap.set(img, { opacity: 0 });
      },
      play() {
        const go = () => {
          const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
          const W = (cv.width = Math.round(r.width * d)), H = (cv.height = Math.round(r.height * d));
          const ctx = cv.getContext("2d")!, pal = palette(img);
          gsap.set(cv, { display: "block", opacity: 1 });
          drawChart(ctx, img, pal, W, H, CELLS[0], GRID[0], d);
          const end = CELLS.length * STEP;
          const tl = gsap.timeline();
          CELLS.slice(1).forEach((c, i) => tl.call(() => drawChart(ctx, img, pal, W, H, c, GRID[i + 1], d), [], (i + 1) * STEP));
          tl.to(img, { opacity: 1, duration: 0.3, ease: "power1.out" }, end)
            .to(cv, { opacity: 0, duration: 0.3, ease: "power1.out", onComplete: () => gsap.set(cv, { display: "none" }) }, end)
            .call(() => {
              const mask = `url("${img.currentSrc || img.src}")`;
              sheen.style.webkitMaskImage = sheen.style.maskImage = mask;
              sheen.classList.add("cat-shine");
            }, [], end + 0.15);
        };
        if (img.complete && img.naturalWidth) go();
        else {
          img.addEventListener("load", go, { once: true });
          img.addEventListener("error", () => gsap.set(img, { opacity: 1 }), { once: true });
        }
      },
    };
  });
  return (
    <div ref={ref} className="cat-stage cat-loom" data-unveil="loom">
      <Pic base={item.img} w={item.w} h={item.h} alt={item.alt} sizes="(max-width: 900px) 90vw, 540px" />
      <canvas aria-hidden="true" />
      <span className="cat-sheen" aria-hidden="true" />
    </div>
  );
}
