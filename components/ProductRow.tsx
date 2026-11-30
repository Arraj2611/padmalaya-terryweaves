"use client";
// One product: a sample cloth hanging from a hook, woven live when it scrolls into view,
// re-woven in another colourway on request, swinging when brushed, and inspectable through the pick glass.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { attachLoupe, inspect } from "@/lib/loupe";
import { addTask, kick, watchVisible, watchWidth } from "@/lib/ticker";
import {
  JACQUARD_WAYS, PATTA_WAYS, TERRY_WAYS, Weaver, cellSize, dprCap, drawLooseEnds, drawShuttle, jacquardCloth,
  pattaCloth, prefersReduced, setup, terryCloth, type Cloth,
} from "@/lib/weave";
import { HookIcon } from "./icons";

export type ProductKind = "jacquard" | "terry" | "patta";
export type Product = {
  kind: ProductKind;
  name: string;
  marathi: string;
  desc: string;
  specs: [string, string][];
  quote: string;
  label: string;
};

const WAYS = { jacquard: JACQUARD_WAYS, terry: TERRY_WAYS, patta: PATTA_WAYS };
const ROWS = { jacquard: 40, terry: 45, patta: 40 };

function clothFor(kind: ProductKind, i: number): Cloth {
  if (kind === "jacquard") return jacquardCloth(JACQUARD_WAYS[i].pal);
  if (kind === "terry") return terryCloth(TERRY_WAYS[i].pal);
  return pattaCloth(PATTA_WAYS[i].pal);
}

const M = 40; // margin for the shuttle to fly out either side
const STRIP = 26; // the shuttle flies in its own thin canvas, moved down row by row

export default function ProductRow({ p, flip }: { p: Product; flip?: boolean }) {
  const ways = WAYS[p.kind];
  const [way, setWay] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<{ reweave: (i: number) => void } | null>(null);
  const dots = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const stageEl = stageRef.current!, swing = swingRef.current!, wrap = wrapRef.current!;
    const cv = clothRef.current!, fxCv = fxRef.current!;
    const reduce = prefersReduced();
    let cl = clothFor(p.kind, 0);
    let st: { cs: number; W: number; Hc: number; F: number; fx: CanvasRenderingContext2D; weaver: Weaver; scale: number } | null = null;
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

    function layout(c: Cloth, animate: boolean, fast: boolean) {
      const dpr = dprCap(2);
      const avail = Math.min(stageEl.clientWidth - 24, 420);
      const cs = cellSize(avail, c.cols, dpr), P = Math.round(cs * dpr);
      const W = c.cols * cs, Hc = c.rows * cs, F = p.kind === "terry" ? 0 : Math.round(Math.max(30, cs * 5.2));
      wrap.style.width = W + "px";
      wrap.style.height = Hc + F + "px";
      const cx = setup(cv, W, Hc + F, dpr);
      const fx = setup(fxCv, W + 2 * M, STRIP, dpr);
      fxCv.style.left = -M + "px";
      const weaver = new Weaver(c, cx, cs, P, {
        band: fast ? 5 : 4, pass: fast ? 190 : 250, wait: fast ? 0 : 150, overshoot: 30,
        startRow: animate ? 0 : c.rows,
      });
      if (F) drawLooseEnds(cx, c, cs, Hc, F);
      st = { cs, W, Hc, F, fx, weaver, scale: Math.max(0.66, Math.min(1, (W / 470) * 1.05)) };
      inspect.delete(cv);
      if (weaver.done) inspect.set(cv, { cl: c, cs });
      drawFx();
      kick();
    }

    const task = (dt: number) => {
      let active = false;
      if (st && started && !st.weaver.done) {
        st.weaver.step(dt);
        if (st.weaver.done) inspect.set(cv, { cl, cs: st.cs });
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

    layout(cl, !reduce, false);
    engine.current = {
      reweave(i: number) {
        cl = clothFor(p.kind, i);
        started = true;
        layout(cl, !reduce, true);
        if (!reduce) sw.om += 0.3;
        kick();
      },
    };
    const removeTask = addTask(task);
    const unwatch = watchVisible(stageEl, (v) => {
      if (v && !started) {
        started = true;
        kick();
      }
    }, "0px", 0.35);
    const unwidth = watchWidth(stageEl, () => layout(cl, false, false));
    const unloupe = attachLoupe(cv);
    stageEl.addEventListener("pointermove", move);
    stageEl.addEventListener("pointerleave", leave);
    stageEl.addEventListener("pointerdown", down);
    return () => {
      removeTask();
      unwatch();
      unwidth();
      unloupe();
      engine.current = null;
      stageEl.removeEventListener("pointermove", move);
      stageEl.removeEventListener("pointerleave", leave);
      stageEl.removeEventListener("pointerdown", down);
    };
  }, [p.kind]);

  // re-weave when a colourway is picked (not on first render)
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    engine.current?.reweave(way);
  }, [way]);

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

  const fringe = p.kind !== "terry";
  return (
    <li className={`prod${flip ? " flip" : ""}`}>
      <div className="prod-stage" ref={stageRef}>
        <div className="prod-swing" ref={swingRef}>
          <div
            className="swatch-wrap"
            ref={wrapRef}
            style={{ aspectRatio: `48 / ${ROWS[p.kind] + (fringe ? 6 : 0)}` } as CSSProperties}
          >
            <div className="hanger" aria-hidden="true">
              <HookIcon />
              <div className="rod" />
            </div>
            <canvas className="swatch" ref={clothRef} role="img" aria-label={`${p.label}, in ${ways[way].name.toLowerCase()}`} />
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
