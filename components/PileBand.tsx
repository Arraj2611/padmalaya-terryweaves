"use client";
// A strip of terry towel you can brush. Loops lean the way your hand (or cursor) moves, catch the light,
// and slowly stand back up, the way a towel's pile does.
import { useEffect, useRef } from "react";
import { addTask, kick, watchVisible, watchWidth } from "@/lib/ticker";
import { TERRY_WAYS, blend, dprCap, drawCells, hash, loopSprite, prefersReduced, setup, terryCloth, type Cloth } from "@/lib/weave";

const PILES = TERRY_WAYS[0].pal.piles;
// how a loop looks as it leans: pushed back into cool shade, or over into warm light
const SHADES: [string, number][] = [["#AAB2C9", 0.5], ["#B9C0D4", 0.25], ["#FFFFFF", 0], ["#F6E7C1", 0.38], ["#EFD9A0", 0.62]];
const DEMO_MS = 1900;

export default function PileBand() {
  const fieldRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const field = fieldRef.current!, cv = cvRef.current!;
    const reduce = prefersReduced();
    let W = 0, H = 0, sp = 12, n = 0, size = 16;
    let x: CanvasRenderingContext2D | null = null, bg: HTMLCanvasElement | null = null;
    let gx = new Float32Array(0), gy = new Float32Array(0), nx = new Float32Array(0), ny = new Float32Array(0), sz = new Float32Array(0);
    let col = new Uint8Array(0);
    // rows of loops, so a small brushed area can be redrawn without touching the rest
    let rowStart = new Int32Array(0), rowY = new Float32Array(0), rowOff = new Float32Array(0), rowCount = 0, cols = 0;
    let dpr = 1;
    let prev: number[] | null = null; // the area redrawn last frame
    let sprites: HTMLCanvasElement[][] = [];
    let energy = 0, visible = false, demoT = -1, demoVariant = 0, demoTimer = 0, seen = false;
    let finger: { x: number; y: number } | null = null;

    function build() {
      W = Math.max(1, field.clientWidth);
      H = Math.max(1, field.clientHeight);
      dpr = dprCap(W < 700 ? 1.5 : 2);
      x = setup(cv, W, H, dpr);
      sp = W < 600 ? 10 : W < 1100 ? 12 : 13;
      size = sp * 1.34;
      const P = Math.round(size * dpr);
      sprites = PILES.map((c) => SHADES.map(([to, t]) => loopSprite(blend(c, to, t), P)));

      // the ground and a woven dobby border, drawn once
      bg = document.createElement("canvas");
      const b = setup(bg, W, H, dpr);
      b.fillStyle = "#BCC2D3";
      b.fillRect(0, 0, W, H);
      const csB = Math.max(3, Math.round(sp * 0.46 * dpr)) / dpr;
      const t = terryCloth(TERRY_WAYS[0].pal);
      const border: Cloth = { ...t, cols: Math.ceil(W / csB) + 1 };
      const bandTop = Math.round(H * 0.72), bandBot = bandTop + 10 * csB;
      drawCells(b, border, csB, Math.round(csB * dpr), 29, 38, 0, border.cols - 1, 0, bandTop - 29 * csB);

      const rh = sp * 0.8, rows = Math.ceil(H / rh) + 1;
      cols = Math.ceil(W / sp) + 2;
      const RS: number[] = [], RY: number[] = [], RO: number[] = [];
      // loops are never quite in rows: jitter each one a little, and vary its size
      const X: number[] = [], Y: number[] = [], C: number[] = [], S: number[] = [];
      for (let r = 0; r < rows; r++) {
        const yy = r * rh;
        if (yy > bandTop - sp * 0.55 && yy < bandBot + sp * 0.35) continue;
        RS.push(X.length);
        RY.push(yy);
        RO.push((r % 2 ? sp / 2 : 0) - sp / 2);
        for (let c = 0; c < cols; c++) {
          const h = r * 131 + c;
          X.push(c * sp + (r % 2 ? sp / 2 : 0) - sp / 2 + (hash(h * 1.3) - 0.5) * sp * 0.28);
          Y.push(yy + (hash(h * 2.7) - 0.5) * sp * 0.22);
          C.push(Math.floor(hash(h) * PILES.length));
          S.push(size * (0.9 + hash(h * 3.1) * 0.2));
        }
      }
      n = X.length;
      RS.push(n);
      rowStart = Int32Array.from(RS);
      rowY = Float32Array.from(RY);
      rowOff = Float32Array.from(RO);
      rowCount = RY.length;
      gx = Float32Array.from(X);
      gy = Float32Array.from(Y);
      col = Uint8Array.from(C);
      sz = Float32Array.from(S);
      nx = new Float32Array(n);
      ny = new Float32Array(n);
      energy = 0;
      prev = null;
      drawRegion(0, 0, W, H);
    }

    /** repaint one rectangle: the ground, then every loop that reaches into it, in row order */
    function drawRegion(x0: number, y0: number, x1: number, y1: number) {
      if (!x || !bg) return;
      x0 = Math.max(0, Math.floor(x0));
      y0 = Math.max(0, Math.floor(y0));
      x1 = Math.min(W, Math.ceil(x1));
      y1 = Math.min(H, Math.ceil(y1));
      if (x1 <= x0 || y1 <= y0) return;
      x.save();
      x.beginPath();
      x.rect(x0, y0, x1 - x0, y1 - y0);
      x.clip();
      x.drawImage(bg, x0 * dpr, y0 * dpr, (x1 - x0) * dpr, (y1 - y0) * dpr, x0, y0, x1 - x0, y1 - y0);
      const k = sp * 0.2, pad = size;
      for (let ri = 0; ri < rowCount; ri++) {
        const ry = rowY[ri];
        if (ry < y0 - pad || ry > y1 + pad) continue;
        const st = rowStart[ri];
        const c0 = Math.max(0, Math.floor((x0 - pad - rowOff[ri]) / sp));
        const c1 = Math.min(cols - 1, Math.ceil((x1 + pad - rowOff[ri]) / sp));
        for (let i = st + c0; i <= st + c1; i++) {
          // light comes from the top left: loops pushed down and right catch it, loops pushed back go into shade
          const lean = ny[i] * 0.75 + nx[i] * 0.5;
          const lv = lean > 0.42 ? 4 : lean > 0.12 ? 3 : lean < -0.42 ? 0 : lean < -0.12 ? 1 : 2;
          const d = sz[i], h = d / 2;
          x.drawImage(sprites[col[i]][lv], gx[i] + nx[i] * k - h, gy[i] + ny[i] * k - h, d, d);
        }
      }
      if (finger) {
        const g = x.createRadialGradient(finger.x, finger.y, 0, finger.x, finger.y, sp * 2.4);
        g.addColorStop(0, "rgba(255,255,255,.55)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = g;
        x.beginPath();
        x.arc(finger.x, finger.y, sp * 2.4, 0, Math.PI * 2);
        x.fill();
      }
      x.restore();
    }

    function brush(px: number, py: number, vx: number, vy: number) {
      const R = sp * 5.2, R2 = R * R;
      for (let i = 0; i < n; i++) {
        const dx = gx[i] - px, dy = gy[i] - py, d2 = dx * dx + dy * dy;
        if (d2 >= R2) continue;
        const f = 1 - Math.sqrt(d2) / R, ff = f * f * 0.9;
        nx[i] = Math.max(-1, Math.min(1, nx[i] + vx * ff));
        ny[i] = Math.max(-1, Math.min(1, ny[i] + vy * ff));
      }
      energy = 1;
      kick();
    }

    function stroke(x0: number, y0: number, x1: number, y1: number, dtMs: number) {
      const dist = Math.hypot(x1 - x0, y1 - y0);
      if (dist < 0.5) return;
      const vx = (x1 - x0) / Math.max(8, dtMs), vy = (y1 - y0) / Math.max(8, dtMs);
      const steps = Math.min(10, Math.ceil(dist / (sp * 1.6)));
      for (let s = 1; s <= steps; s++) brush(x0 + ((x1 - x0) * s) / steps, y0 + ((y1 - y0) * s) / steps, vx, vy);
    }

    // a demo stroke shows the pile is alive: a fingertip sweeps across and the loops follow it
    const demoPos = (u: number) => {
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const yMid = H * (demoVariant % 2 ? 0.48 : 0.34);
      return {
        x: -W * 0.05 + e * W * 1.1,
        y: yMid + Math.sin(e * Math.PI * (demoVariant % 3 === 2 ? 3 : 2) + demoVariant) * H * 0.16,
      };
    };
    function startDemo() {
      if (reduce || !visible) return;
      demoT = 0;
      kick();
    }
    function scheduleDemo(ms: number) {
      clearTimeout(demoTimer);
      demoTimer = window.setTimeout(startDemo, ms);
    }

    const task = (dt: number) => {
      if (!visible) return false;
      let active = false;
      if (demoT >= 0) {
        const u0 = demoT / DEMO_MS;
        demoT += dt;
        const u1 = Math.min(1, demoT / DEMO_MS);
        const a = demoPos(u0), b = demoPos(u1);
        stroke(a.x, a.y, b.x, b.y, dt);
        finger = b;
        if (u1 >= 1) {
          demoT = -1;
          finger = null;
          demoVariant++;
          scheduleDemo(9000);
        }
        active = true;
      }
      if (energy > 0) {
        const f = Math.exp(-dt / 1700);
        let m = 0, bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
        for (let i = 0; i < n; i++) {
          const ax = nx[i], ay = ny[i];
          if (ax === 0 && ay === 0) continue;
          const a = Math.abs(ax) + Math.abs(ay);
          if (a < 0.004) {
            nx[i] = 0;
            ny[i] = 0;
          } else {
            nx[i] = ax * f;
            ny[i] = ay * f;
            if (a > m) m = a;
          }
          if (gx[i] < bx0) bx0 = gx[i];
          if (gx[i] > bx1) bx1 = gx[i];
          if (gy[i] < by0) by0 = gy[i];
          if (gy[i] > by1) by1 = gy[i];
        }
        if (finger) {
          const r = sp * 2.6;
          bx0 = Math.min(bx0, finger.x - r); bx1 = Math.max(bx1, finger.x + r);
          by0 = Math.min(by0, finger.y - r); by1 = Math.max(by1, finger.y + r);
        }
        const pad = size;
        const cur = bx1 >= bx0 ? [bx0 - pad, by0 - pad, bx1 + pad, by1 + pad] : null;
        const box = cur && prev
          ? [Math.min(cur[0], prev[0]), Math.min(cur[1], prev[1]), Math.max(cur[2], prev[2]), Math.max(cur[3], prev[3])]
          : cur || prev;
        if (box) drawRegion(box[0], box[1], box[2], box[3]);
        prev = cur;
        if (m < 0.02 && demoT < 0) {
          if (m > 0) {
            nx.fill(0);
            ny.fill(0);
            if (cur) drawRegion(cur[0], cur[1], cur[2], cur[3]);
          }
          prev = null;
          energy = 0;
        }
        active = true;
      }
      return active;
    };

    let lp: { x: number; y: number; t: number } | null = null;
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, t = performance.now();
      if (lp) stroke(lp.x, lp.y, px, py, t - lp.t);
      lp = { x: px, y: py, t };
      if (demoT >= 0) {
        demoT = -1;
        finger = null;
      }
      scheduleDemo(12000);
    };
    const leave = () => {
      lp = null;
    };

    build();
    const removeTask = addTask(task);
    const unwatch = watchVisible(field, (v) => {
      visible = v;
      if (v) {
        if (!seen) {
          seen = true;
          scheduleDemo(500);
        }
        kick();
      }
    }, "0px", 0.4);
    const unwidth = watchWidth(field, build);
    field.addEventListener("pointermove", move);
    field.addEventListener("pointerleave", leave);
    field.addEventListener("pointercancel", leave);
    field.addEventListener("pointerup", leave);
    return () => {
      removeTask();
      unwatch();
      unwidth();
      clearTimeout(demoTimer);
      field.removeEventListener("pointermove", move);
      field.removeEventListener("pointerleave", leave);
      field.removeEventListener("pointercancel", leave);
      field.removeEventListener("pointerup", leave);
    };
  }, []);

  return (
    <section className="pile" id="towels" aria-labelledby="pile-title">
      <div className="wrap pile-head">
        <h2 id="pile-title">Feel the pile</h2>
        <p>
          A terry towel is woven with a second warp that rises into loops. Those loops do the soaking, and the weight, GSM,
          is set to your order.
        </p>
        <p className="pile-hint" aria-hidden="true">
          <span className="hint-hover">Move across the towel</span>
          <span className="hint-touch">Swipe across the towel</span>
        </p>
      </div>
      <div className="pile-field" ref={fieldRef}>
        <canvas ref={cvRef} aria-hidden="true" />
      </div>
    </section>
  );
}
