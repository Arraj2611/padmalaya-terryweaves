"use client";
// Loose threads drifting through the hero: zari, indigo and madder yarn that ripples slowly,
// twists as it runs, and parts around the cursor or a finger.
import { useEffect, useRef } from "react";
import { addTask, kick, watchVisible } from "@/lib/ticker";
import { dprCap, hash, prefersReduced, setup } from "@/lib/weave";

type Thread = {
  y0: number; amp: number; k: number; w: number; ph: number; drift: number;
  rgb: string; hi: string; a: number; lw: number; dash: number; d: Float32Array;
};

const YARN: [string, string, number][] = [
  // rgb, highlight, weight
  ["201,155,63", "246,226,164", 5],
  ["221,184,102", "255,240,200", 3],
  ["82,99,184", "175,186,236", 3],
  ["161,62,53", "226,150,140", 1],
];

export default function ThreadStream() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!, hero = cv.parentElement as HTMLElement;
    if (prefersReduced()) return;
    let W = 0, H = 0, x: CanvasRenderingContext2D | null = null, step = 56, N = 0;
    let threads: Thread[] = [];
    let visible = true, small = false, acc = 0;
    const p = { x: -9999, y: -9999 };
    const QUIET = 14000;
    let lastActive = performance.now();
    const wake = () => {
      lastActive = performance.now();
      kick();
    };

    function build() {
      const r = hero.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      small = W < 700;
      x = setup(cv, W, H, small ? 1 : dprCap(1.5));
      const count = W < 600 ? 7 : W < 1000 ? 11 : 15;
      step = W < 600 ? 38 : 54;
      N = Math.ceil(W / step) + 3;
      const total = YARN.reduce((n, y) => n + y[2], 0);
      threads = Array.from({ length: count }, (_, i) => {
        let pickN = hash(i * 9.7 + 3) * total, yi = 0;
        while (pickN > YARN[yi][2]) { pickN -= YARN[yi][2]; yi++; }
        const [rgb, hi] = YARN[yi];
        return {
          y0: H * (0.05 + (0.9 * (i + 0.5 + (hash(i * 3.3) - 0.5) * 0.7)) / count),
          amp: 10 + hash(i * 1.7) * 34,
          k: (Math.PI * 2) / (420 + hash(i * 5.1) * 620),
          w: 0.00016 + hash(i * 2.3) * 0.00032,
          ph: hash(i * 7.9) * Math.PI * 2,
          drift: 8 + hash(i * 4.4) * 18,
          rgb, hi,
          a: 0.2 + hash(i * 6.2) * 0.26,
          lw: 1 + hash(i * 8.8) * 1.5,
          dash: 3 + hash(i * 2.9) * 4,
          d: new Float32Array(N),
        };
      });
    }

    const px = new Float32Array(256), py = new Float32Array(256);
    const task = (dt: number, now: number) => {
      if (!visible || !x) return false;
      // the threads drift while someone is around; after a quiet spell they settle and the loop sleeps
      if (now - lastActive > QUIET) return false;
      // 30 frames a second of slowly drifting thread reads the same as 60 and costs half (25 on phones)
      acc += dt;
      if (acc < (small ? 40 : 30)) return true;
      dt = acc;
      acc = 0;
      x.clearRect(0, 0, W, H);
      const R = W < 600 ? 90 : 130, ease = 1 - Math.exp(-dt / 110);
      for (const t of threads) {
        const n = Math.min(N, 256);
        for (let j = 0; j < n; j++) {
          const xx = (j - 1) * step;
          let yy = t.y0 + t.amp * Math.sin(t.k * xx + t.w * now + t.ph)
            + t.amp * 0.35 * Math.sin(1.7 * t.k * xx - 0.6 * t.w * now + t.ph * 1.3)
            + t.drift * Math.sin(now * 0.00009 + t.ph);
          // part around the pointer
          const dx = xx - p.x, dy = yy - p.y, dist = Math.hypot(dx, dy);
          const target = dist < R ? Math.sign(dy || 1) * (R - dist) * 0.6 : 0;
          t.d[j] += (target - t.d[j]) * ease;
          yy += t.d[j];
          px[j] = xx;
          py[j] = yy;
        }
        x.beginPath();
        x.moveTo(px[0], py[0]);
        for (let j = 1; j < n - 1; j++) x.quadraticCurveTo(px[j], py[j], (px[j] + px[j + 1]) / 2, (py[j] + py[j + 1]) / 2);
        x.lineTo(px[n - 1], py[n - 1]);
        x.setLineDash([]);
        x.lineCap = "round";
        x.strokeStyle = `rgba(${t.rgb},${t.a})`;
        x.lineWidth = t.lw;
        x.stroke();
        // the twist of the yarn, sliding along as if being drawn into the loom
        x.setLineDash([t.dash, t.dash * 1.6]);
        x.lineDashOffset = -now * 0.018;
        x.strokeStyle = `rgba(${t.hi},${t.a * 0.9})`;
        x.lineWidth = Math.max(0.6, t.lw * 0.4);
        x.stroke();
      }
      return true;
    };

    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      p.x = e.clientX - r.left;
      p.y = e.clientY - r.top;
      wake();
    };
    const leave = () => {
      p.x = -9999;
      p.y = -9999;
    };

    build();
    const removeTask = addTask(task);
    const unwatch = watchVisible(hero, (v) => {
      visible = v;
      if (v) kick();
    });
    const ro = new ResizeObserver(() => {
      const r = hero.getBoundingClientRect();
      if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 40) build();
    });
    ro.observe(hero);
    hero.addEventListener("pointermove", move);
    addEventListener("scroll", wake, { passive: true });
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("pointercancel", leave);
    return () => {
      removeEventListener("scroll", wake);
      removeTask();
      unwatch();
      ro.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      hero.removeEventListener("pointercancel", leave);
    };
  }, []);

  return <canvas className="hero-threads" ref={ref} aria-hidden="true" />;
}
