"use client";
// Jacquard chaddars: woven onto the page pass by pass with the site's shuttle reveal, a gold weft trailing the shuttle.
import { useRef } from "react";
import type { Item } from "@/lib/catalogue";
import { Reveal } from "@/lib/reveal";
import Pic from "../Pic";
import { useUnveil } from "./useUnveil";

const PASSES = 14, PASS_MS = 136;

function shuttle(x: CanvasRenderingContext2D, cx: number, cy: number, dir: number, d: number) {
  const L = 64 * d, h = 11 * d;
  x.save();
  x.translate(cx, cy);
  x.scale(dir, 1);
  x.shadowColor = "rgba(0,0,0,.35)";
  x.shadowBlur = 8 * d;
  x.shadowOffsetY = 3 * d;
  const g = x.createLinearGradient(0, -h, 0, h);
  g.addColorStop(0, "#E2B36A");
  g.addColorStop(0.5, "#B8862B");
  g.addColorStop(1, "#6E4D0E");
  x.fillStyle = g;
  x.beginPath();
  x.moveTo(L * 0.5, 0);
  x.quadraticCurveTo(L * 0.2, -h, -L * 0.3, -h * 0.8);
  x.lineTo(-L * 0.5, 0);
  x.lineTo(-L * 0.3, h * 0.8);
  x.quadraticCurveTo(L * 0.2, h, L * 0.5, 0);
  x.fill();
  x.shadowColor = "transparent";
  x.fillStyle = "#F6E2A4";
  x.fillRect(-L * 0.15, -h * 0.28, L * 0.3, h * 0.56);
  x.restore();
}

export default function Loom({ item }: { item: Item }) {
  const ref = useRef<HTMLDivElement>(null);
  useUnveil(ref, (el) => {
    const img = el.querySelector("img")!, cloth = el.querySelector<HTMLCanvasElement>(".cat-weave")!, top = el.querySelector<HTMLCanvasElement>(".cat-shuttle")!;
    return {
      hide() {
        img.style.opacity = "0";
      },
      play() {
        const go = () => {
          const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
          const W = (cloth.width = top.width = Math.round(r.width * d)), H = (cloth.height = top.height = Math.round(r.height * d));
          const cx = cloth.getContext("2d")!, tx = top.getContext("2d")!;
          const rev = new Reveal(img, cx, W, H, { passes: PASSES, pass: PASS_MS });
          let last = performance.now();
          const frame = (now: number) => {
            rev.step(now - last);
            last = now;
            tx.clearRect(0, 0, W, H);
            if (rev.shuttleVisible) {
              const y = rev.shuttleY - H / PASSES / 2, dir = rev.fromX < 0 ? 1 : -1;
              tx.strokeStyle = "#DDB866";
              tx.lineWidth = 1.4 * d;
              tx.globalAlpha = 0.9;
              tx.beginPath();
              tx.moveTo(Math.max(0, Math.min(W, rev.fromX)), y);
              tx.lineTo(rev.shuttleX, y);
              tx.stroke();
              tx.globalAlpha = 1;
              shuttle(tx, rev.shuttleX, y, dir, d);
            }
            if (!rev.done) requestAnimationFrame(frame);
            else {
              img.style.transition = "opacity .3s";
              img.style.opacity = "1";
              setTimeout(() => {
                cloth.style.display = top.style.display = "none";
              }, 320);
            }
          };
          requestAnimationFrame(frame);
        };
        if (img.complete && img.naturalWidth) go();
        else img.addEventListener("load", go, { once: true });
      },
    };
  });
  return (
    <div ref={ref} className="cat-stage cat-loom" data-unveil="loom">
      <Pic base={item.img} w={item.w} h={item.h} alt={item.alt} sizes="(max-width: 900px) 90vw, 540px" />
      <canvas className="cat-weave" aria-hidden="true" />
      <canvas className="cat-shuttle" aria-hidden="true" />
    </div>
  );
}
