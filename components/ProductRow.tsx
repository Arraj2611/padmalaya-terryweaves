"use client";
// One product: the real piece folded over a hook (rendered thread by thread offline, one picture per
// colourway), woven onto the canvas when it scrolls into view, re-woven over itself in another colourway on
// request, swinging when brushed, and inspectable through the pick glass.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { attachLoupe, inspect } from "@/lib/loupe";
import { Reveal, loadImage } from "@/lib/reveal";
import { addTask, kick, watchVisible, watchWidth } from "@/lib/ticker";
import { JACQUARD_WAYS, PATTA_WAYS, TERRY_WAYS, dprCap, drawShuttle, prefersReduced, setup } from "@/lib/weave";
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
// picture size (px) of each product's renders: every colourway of a product shares one silhouette
const SIZE = { jacquard: [1000, 989], terry: [1000, 894], patta: [1000, 1016] } as const;
const src = (kind: ProductKind, i: number) => `/products/${kind}-${WAYS[kind][i].id}.webp`;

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
    const [iw, ih] = SIZE[p.kind];
    const pics = new Map<number, Promise<HTMLImageElement>>();
    const get = (i: number) => {
      if (!pics.has(i)) pics.set(i, loadImage(src(p.kind, i)));
      return pics.get(i)!;
    };
    let cur = 0, pic: HTMLImageElement | null = null, dead = false;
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
      reweave(i: number) {
        cur = i;
        started = true;
        get(i).then((im) => {
          if (dead || cur !== i) return;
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
        get(0).then((im) => {
          if (!dead && !pic) weave(im, !reduce, false);
        });
    }, "600px", 0);
    const unwatch = watchVisible(stageEl, (v) => {
      if (v && !started) {
        started = true;
        kick();
        // the other colourways are likely next: warm them up quietly
        setTimeout(() => ways.forEach((_, i) => i && get(i)), 2500);
      }
    }, "0px", 0.35);
    const unwidth = watchWidth(stageEl, () => {
      if (size() && pic) weave(pic, false, false);
    });
    const unloupe = attachLoupe(cv);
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

  return (
    <li className={`prod${flip ? " flip" : ""}`}>
      <div className="prod-stage" ref={stageRef}>
        <div className="prod-swing" ref={swingRef}>
          <div
            className="swatch-wrap"
            ref={wrapRef}
            style={{ aspectRatio: `${SIZE[p.kind][0]} / ${SIZE[p.kind][1]}` } as CSSProperties}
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
