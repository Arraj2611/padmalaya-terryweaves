"use client";
// The page ends the way a chaddar does: in a knotted fringe that swings when you brush past it.
import { useEffect, useRef } from "react";
import { addTask, kick, watchVisible, watchWidth } from "@/lib/ticker";
import { dprCap, makeFringe, prefersReduced, setup, type Fringe } from "@/lib/weave";

export default function FootFringe() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current!, footer = (cv.previousElementSibling as HTMLElement) || cv;
    const reduce = prefersReduced();
    let F: { x: CanvasRenderingContext2D; w: number; h: number; fringe: Fringe; still: boolean } | null = null;
    let visible = false, breeze = 0;

    function build() {
      const w = Math.max(1, cv.parentElement!.clientWidth), h = 60, gap = 6.5;
      const xs = Array.from({ length: Math.floor(w / gap) }, (_, i) => i * gap + gap / 2);
      F = { x: setup(cv, w, h, dprCap(2)), w, h, fringe: makeFringe(xs, 0, 50, 5, "#1E2A62", 2.6), still: false };
      draw();
    }
    function draw() {
      if (!F) return;
      F.x.clearRect(0, 0, F.w, F.h);
      F.fringe.draw(F.x, 1);
    }
    const task = (dt: number) => {
      if (!F) return false;
      const moving = F.fringe.step(dt / 1000);
      if (moving || !F.still) draw();
      F.still = !moving;
      return moving;
    };

    let lx: number | null = null, lt = 0;
    const move = (e: PointerEvent) => {
      if (reduce || !F) return;
      const now = performance.now(), x = e.clientX - cv.getBoundingClientRect().left;
      if (lx !== null) {
        const v = (x - lx) / Math.max(8, now - lt);
        if (Math.abs(v) > 0.05) {
          F.fringe.impulse(x, v);
          F.still = false;
          kick();
        }
      }
      lx = x;
      lt = now;
    };
    const leave = () => {
      lx = null;
    };
    // now and then a breath of air runs along it
    const gust = () => {
      if (F && visible && !reduce) {
        const x0 = Math.random() * F.w, v = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.3);
        for (let k = 0; k < 5; k++) F.fringe.impulse(x0 + k * 60 * Math.sign(v), v * (1 - k * 0.15));
        F.still = false;
        kick();
      }
      breeze = window.setTimeout(gust, 5200 + Math.random() * 3800);
    };

    build();
    const removeTask = addTask(task);
    const unwatch = watchVisible(cv, (v) => {
      visible = v;
    });
    const unwidth = watchWidth(cv.parentElement!, build);
    breeze = window.setTimeout(gust, 2400);
    for (const el of [footer, cv]) {
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
    }
    return () => {
      removeTask();
      unwatch();
      unwidth();
      clearTimeout(breeze);
      for (const el of [footer, cv]) {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      }
    };
  }, []);

  return <canvas className="foot-fringe" ref={ref} aria-hidden="true" />;
}
