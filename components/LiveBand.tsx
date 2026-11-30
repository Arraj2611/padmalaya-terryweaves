"use client";
// A chaddar border woven across the full width when it scrolls into view; afterwards a glint
// keeps running along its zari threads.
import { useEffect, useRef } from "react";
import { addTask, kick, wakeIn, watchVisible, watchWidth } from "@/lib/ticker";
import { Weaver, bandCloth, dprCap, drawShuttle, glintMask, prefersReduced, setup } from "@/lib/weave";

const SWEEP = 2600, PERIOD = 7600;

export default function LiveBand({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current!, cv = clothRef.current!, fxCv = fxRef.current!;
    const reduce = prefersReduced();
    let st: {
      W: number; H: number; fx: CanvasRenderingContext2D; weaver: Weaver; mask: HTMLCanvasElement | null; t: number; dirty: boolean; dpr: number; cs: number;
    } | null = null;
    let started = reduce, visible = false;

    function build(animate: boolean) {
      const dpr = dprCap(2);
      const W = Math.max(1, host.clientWidth), cs = Math.max(3, Math.round(5 * dpr)) / dpr, cols = Math.ceil(W / cs);
      const cl = bandCloth(cols), H = cl.rows * cs;
      const cx = setup(cv, W, H, dpr);
      const fx = setup(fxCv, W, H, dpr);
      const weaver = new Weaver(cl, cx, cs, Math.round(cs * dpr), {
        band: 3, pass: Math.min(900, 380 + W * 0.22), overshoot: 40, startRow: animate ? 0 : cl.rows,
      });
      st = { W, H, fx, weaver, mask: weaver.done ? glintMask(cl, cs, dpr) : null, t: 0, dirty: false, dpr, cs };
      kick();
    }

    const task = (dt: number, now: number) => {
      if (!st) return false;
      const w = st.weaver, x = st.fx;
      if (!w.done) {
        if (!started) return false;
        w.step(dt);
        x.clearRect(0, 0, st.W, st.H);
        if (w.shuttleVisible) drawShuttle(x, w.shuttleX, Math.min(st.H - 6, w.shuttleY), w.fromX, 0.9);
        if (w.done) st.mask = glintMask(w.cl, st.cs, st.dpr);
        return true;
      }
      if (!visible || reduce || !st.mask) {
        if (st.dirty) {
          x.clearRect(0, 0, st.W, st.H);
          st.dirty = false;
        }
        return false;
      }
      if (!st.t) st.t = now; // the glint clock starts when the band is first seen woven
      const into = (now - st.t) % PERIOD, phase = into / SWEEP;
      if (phase >= 1) {
        // between sweeps: clear once and let the loop sleep until the light comes round again
        if (st.dirty) {
          x.clearRect(0, 0, st.W, st.H);
          st.dirty = false;
        }
        wakeIn(PERIOD - into);
        return false;
      }
      x.clearRect(0, 0, st.W, st.H);
      {
        const band = 260, u = -band + phase * (st.W + 2 * band);
        const g = x.createLinearGradient(u - band, 0, u + band, 0);
        g.addColorStop(0, "rgba(255,240,205,0)");
        g.addColorStop(0.5, "rgba(255,244,214,.7)");
        g.addColorStop(1, "rgba(255,240,205,0)");
        x.fillStyle = g;
        x.fillRect(Math.max(0, u - band), 0, band * 2, st.H);
        x.globalCompositeOperation = "destination-in";
        x.drawImage(st.mask, 0, 0, st.mask.width / st.dpr, st.H);
        x.globalCompositeOperation = "source-over";
      }
      st.dirty = true;
      return true;
    };

    build(!reduce);
    const removeTask = addTask(task);
    const unwatch = watchVisible(host, (v) => {
      visible = v;
      if (v && !started) started = true;
      if (v) kick();
    }, "0px", 0.6);
    const unwidth = watchWidth(host, () => build(false));
    return () => {
      removeTask();
      unwatch();
      unwidth();
    };
  }, []);

  return (
    <div className={`live-band ${className}`} ref={hostRef} aria-hidden="true">
      <canvas ref={clothRef} />
      <canvas className="live-band-fx" ref={fxRef} />
    </div>
  );
}
