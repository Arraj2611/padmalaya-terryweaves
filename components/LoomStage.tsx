"use client";
// The hero loom: our lotus Jacquard chaddar (rendered thread by thread offline) is woven onto the canvas pass
// by pass, its fringe knots itself, and then a glint of light keeps running over the zari threads. The cloth
// hangs from its rod, sways a little, tilts towards the cursor, and the fringe swings when brushed.
import { useEffect, useRef } from "react";
import { attachLoupe, inspect } from "@/lib/loupe";
import { Reveal, loadImage } from "@/lib/reveal";
import { addTask, kick, wakeIn, watchVisible, watchWidth } from "@/lib/ticker";
import { dprCap, drawShuttle, makeFringe, mix, prefersReduced, setup, type Fringe } from "@/lib/weave";

const IMG = { full: "/hero/chaddar.webp", small: "/hero/chaddar-sm.webp", glint: "/hero/glint.png" };
const ASPECT = 1700 / 1120; // cloth height / width
const WARP = "#26389a"; // the fringe is the indigo warp left unwoven

const MARGIN = 44; // room either side of the cloth for the shuttle to fly out
const SWEEP = 1800; // one pass of the glint
const PERIOD = 5200; // how often it comes round
const STRIP = 28; // the shuttle flies in its own thin canvas, moved down row by row

type State = {
  dpr: number; cs: number; W: number; Hc: number; L: number; FH: number;
  fx: CanvasRenderingContext2D; gx: CanvasRenderingContext2D; sx: CanvasRenderingContext2D;
  fringe: Fringe; weaver: Reveal;
  tie: number; tieT: number; grow: number;
  mask: HTMLCanvasElement | null; glintT: number; glintO: number | null; glintDirty: boolean;
  pointer: { x: number; y: number } | null;
  fxStill: boolean; shuttleShown: boolean;
};

export default function LoomStage() {
  const tiltRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const clothRef = useRef<HTMLCanvasElement>(null);
  const glintRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);
  const shuttleRef = useRef<HTMLCanvasElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const srcRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const tilt = tiltRef.current!, glow = glowRef.current!, stage = stageRef.current!;
    const clothCv = clothRef.current!, glintCv = glintRef.current!, fxCv = fxRef.current!, shuttleCv = shuttleRef.current!;
    const figure = tilt.parentElement as HTMLElement;
    const hero = (stage.closest("section") as HTMLElement) || document.body;
    const reduce = prefersReduced();
    let s: State | null = null;
    let pic: HTMLImageElement | null = null, glintPic: HTMLImageElement | null = null;
    let dead = false;
    let visible = true;
    const tl = { rx: 0, ry: 0, tx: 0, ty: 0 };

    function build(animate: boolean) {
      if (!pic) return;
      const dpr = dprCap(2);
      const W = Math.floor(Math.min(figure.clientWidth, 470)), cs = W / 103;
      const Hc = Math.round(W * ASPECT), L = Math.round(Math.max(54, cs * 10)), FH = Hc + L + 14;
      stage.style.width = W + "px";
      stage.style.height = FH + "px";
      const cx = setup(clothCv, W, Hc, dpr);
      const gx = setup(glintCv, W, Hc, 1);
      const fx = setup(fxCv, W + 2 * MARGIN, FH, dpr);
      fxCv.style.left = -MARGIN + "px";
      const sx = setup(shuttleCv, W + 2 * MARGIN, STRIP, dpr);
      shuttleCv.style.left = -MARGIN + "px";
      const n = Math.round(W / 4.2), pitch = W / n;
      const xs = Array.from({ length: n }, (_, c) => MARGIN + c * pitch + pitch / 2);
      const fringe = makeFringe(xs, Hc, L, 5, mix(WARP, 0.04), Math.max(1.5, pitch * 0.5));
      const weaver = new Reveal(pic, cx, W, Hc, { passes: 16, pass: 260, wait: animate ? 500 : 0, overshoot: MARGIN - 6, done: !animate });
      s = {
        dpr, cs, W, Hc, L, FH, fx, gx, sx, fringe, weaver,
        tie: animate ? 0 : 1, tieT: 0, grow: animate ? 0 : 1,
        mask: null, glintT: animate ? 0 : PERIOD - 900, glintO: null, glintDirty: false, pointer: null,
        fxStill: false, shuttleShown: true,
      };
      inspect.delete(clothCv);
      stage.classList.toggle("done", !animate);
      if (!animate) finished();
      drawFringe();
      drawShuttleStrip();
      kick();
    }

    function finished() {
      if (!s) return;
      if (glintPic) {
        const m = document.createElement("canvas");
        setup(m, s.W, s.Hc, 1).drawImage(glintPic, 0, 0, s.W, s.Hc);
        s.mask = m;
      }
      if (pic) inspect.set(clothCv, { img: pic, w: s.W, h: s.Hc });
      // the pick glass always gets the full-resolution threads
      if (pic && !(pic.currentSrc || pic.src).endsWith(IMG.full)) {
        const { W, Hc } = s;
        loadImage(IMG.full).then((im) => {
          if (!dead && s && s.W === W) inspect.set(clothCv, { img: im, w: W, h: Hc });
        });
      }
      stage.classList.add("done");
      hintRef.current?.classList.add("show");
    }

    /** the fringe is only redrawn while it moves or knots itself */
    function drawFringe() {
      if (!s) return;
      const still = (s.tie === 0 || s.tie === 1) && s.grow >= 1 && s.fringe.rest();
      if (still && s.fxStill) return;
      s.fx.clearRect(0, 0, s.W + 2 * MARGIN, s.FH);
      // the warp ends only appear once the last pick is beaten in, dropping down before they are knotted
      if (s.grow > 0) {
        s.fx.save();
        s.fx.beginPath();
        s.fx.rect(0, s.Hc - 2, s.W + 2 * MARGIN, (s.FH - s.Hc + 2) * s.grow);
        s.fx.clip();
        s.fringe.draw(s.fx, s.tie);
        s.fx.restore();
      }
      s.fxStill = still;
    }

    function drawShuttleStrip() {
      if (!s) return;
      const w = s.weaver, sw = s.W + 2 * MARGIN;
      if (!w.shuttleVisible) {
        if (s.shuttleShown) {
          s.sx.clearRect(0, 0, sw, STRIP);
          s.shuttleShown = false;
        }
        return;
      }
      s.sx.clearRect(0, 0, sw, STRIP);
      drawShuttle(s.sx, MARGIN + w.shuttleX, STRIP / 2, MARGIN + w.fromX, 1);
      shuttleCv.style.transform = `translate3d(0,${(w.shuttleY - STRIP / 2).toFixed(1)}px,0)`;
      s.shuttleShown = true;
    }

    /** returns true while it needs frames; between sweeps it sleeps and wakes the loop for the next one */
    function drawGlint(now: number) {
      if (!s || !s.mask) return false;
      if (s.glintO === null) s.glintO = now - s.glintT; // the glint clock starts when the cloth is finished
      const into = (now - s.glintO) % PERIOD;
      const phase = into / SWEEP, sweeping = phase < 1;
      const g = s.gx, W = s.W, H = s.Hc;
      if (!sweeping && !s.pointer) {
        if (s.glintDirty) {
          g.clearRect(0, 0, W, H);
          s.glintDirty = false;
        }
        wakeIn(PERIOD - into);
        return false;
      }
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, W, H);
      // a diagonal band whose centre travels from beyond the top-left corner to beyond the bottom-right
      const band = 230, u = -band - 40 + phase * (W + H + 2 * band + 80), bx = u - band;
      const sweepGrad = (a: number) => {
        const gr = g.createLinearGradient(bx, 0, bx + band, band);
        gr.addColorStop(0, "rgba(255,240,205,0)");
        gr.addColorStop(0.5, `rgba(255,244,214,${a})`);
        gr.addColorStop(1, "rgba(255,240,205,0)");
        return gr;
      };
      if (sweeping) {
        g.fillStyle = sweepGrad(0.95);
        g.fillRect(0, 0, W, H);
      }
      if (s.pointer) {
        const { x, y } = s.pointer, R = 86;
        const rg = g.createRadialGradient(x, y, 0, x, y, R);
        rg.addColorStop(0, "rgba(255,246,222,.7)");
        rg.addColorStop(1, "rgba(255,246,222,0)");
        g.fillStyle = rg;
        g.fillRect(x - R, y - R, 2 * R, 2 * R);
      }
      g.globalCompositeOperation = "destination-in";
      g.drawImage(s.mask, 0, 0, W, H);
      g.globalCompositeOperation = "source-over";
      // and a faint satin sheen over the whole cloth as the light passes
      if (sweeping) {
        g.fillStyle = sweepGrad(0.13);
        g.fillRect(0, 0, W, H);
      }
      s.glintDirty = true;
      return true;
    }

    /** eases the tilt towards the cursor; returns true while it is still moving */
    function stepTilt(dt: number) {
      const gx = -tl.ty * 5, gy = tl.tx * 8;
      if (Math.abs(gx - tl.rx) < 0.01 && Math.abs(gy - tl.ry) < 0.01) return false;
      const k = 1 - Math.exp(-dt / 160);
      tl.rx += (gx - tl.rx) * k;
      tl.ry += (gy - tl.ry) * k;
      tilt.style.transform = `perspective(1400px) rotateX(${tl.rx.toFixed(3)}deg) rotateY(${tl.ry.toFixed(3)}deg)`;
      glow.style.transform = `translate3d(${(-tl.ry * 2.2).toFixed(2)}px, ${(tl.rx * 1.6).toFixed(2)}px, 0)`;
      return true;
    }

    const task = (dt: number, now: number) => {
      if (!s) return false;
      let active = false;
      const w = s.weaver;
      if (!w.done) {
        w.step(dt);
        active = true;
        if (w.done) finished();
      } else if (s.grow < 1) {
        s.grow = Math.min(1, s.grow + dt / 420);
        s.fxStill = false;
        active = true;
      } else if (s.tie < 1) {
        s.tieT += dt / 900;
        s.tie = 1 - Math.pow(1 - Math.min(1, s.tieT), 3);
        s.fxStill = false;
        active = true;
      }
      if (s.fringe.step(dt / 1000)) {
        s.fxStill = false;
        active = true;
      }
      drawFringe();
      drawShuttleStrip();
      if (visible && !reduce) {
        if (w.done && s.tie >= 1 && drawGlint(now)) active = true;
        if (stepTilt(dt)) active = true;
      }
      return active;
    };

    /* pointer: tilt towards the cursor anywhere in the hero */
    const onHeroMove = (e: PointerEvent) => {
      if (reduce || e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      tl.tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth * 0.5)));
      tl.ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.4)) / (innerHeight * 0.6)));
      kick();
    };
    const onHeroLeave = () => {
      tl.tx = 0;
      tl.ty = 0;
      kick();
    };

    /* pointer over the cloth: the glint follows it, and the fringe swings when brushed */
    let lx: number | null = null, lt = 0;
    const onStageMove = (e: PointerEvent) => {
      if (!s || reduce) return;
      const r = fxCv.getBoundingClientRect();
      const sx = r.width / (s.W + 2 * MARGIN) || 1, sy = r.height / s.FH || 1;
      const x = (e.clientX - r.left) / sx, y = (e.clientY - r.top) / sy;
      s.pointer =
        e.pointerType === "mouse" && s.weaver.done && x >= MARGIN && x <= MARGIN + s.W && y >= 0 && y <= s.Hc
          ? { x: x - MARGIN, y }
          : null;
      const now = performance.now();
      if (y > s.Hc - 24 && s.tie > 0.9) {
        if (lx !== null) {
          const v = (x - lx) / Math.max(8, now - lt);
          if (Math.abs(v) > 0.05) {
            s.fringe.impulse(x, v);
            s.fxStill = false;
          }
        }
        lx = x;
        lt = now;
      } else lx = null;
      kick();
    };
    const onStageLeave = () => {
      lx = null;
      if (s) s.pointer = null;
      kick();
    };

    const heroInView = stage.getBoundingClientRect().top < innerHeight;
    // the picture is already being fetched by the <img> in the page's HTML; wait for whichever size the browser chose
    const srcImg = srcRef.current!;
    const ready = () => {
      if (dead || pic) return;
      // a srcset <img> reports its size in css pixels, not image pixels; a plain Image of the chosen file
      // (already in the cache) gives the true pixel size that canvas drawImage works in
      loadImage(srcImg.currentSrc || srcImg.src).then((im) => {
        if (dead || pic) return;
        pic = im;
        build(!reduce && heroInView);
      });
    };
    if (srcImg.complete && srcImg.naturalWidth) ready();
    else srcImg.addEventListener("load", ready, { once: true });
    loadImage(IMG.glint).then((im) => {
      if (dead) return;
      glintPic = im;
      if (s?.weaver.done) finished();
    });
    const removeTask = addTask(task);
    const unwatch = watchVisible(hero, (v) => {
      visible = v;
      if (v) kick();
    });
    const unwidth = watchWidth(figure, () => build(false));
    const unloupe = attachLoupe(clothCv);
    hero.addEventListener("pointermove", onHeroMove);
    hero.addEventListener("pointerleave", onHeroLeave);
    stage.addEventListener("pointermove", onStageMove);
    stage.addEventListener("pointerleave", onStageLeave);
    return () => {
      dead = true;
      removeTask();
      unwatch();
      unwidth();
      unloupe();
      hero.removeEventListener("pointermove", onHeroMove);
      hero.removeEventListener("pointerleave", onHeroLeave);
      stage.removeEventListener("pointermove", onStageMove);
      stage.removeEventListener("pointerleave", onStageLeave);
    };
  }, []);

  return (
    <figure className="loom">
      <div className="loom-glow" ref={glowRef} aria-hidden="true" />
      <div className="loom-tilt" ref={tiltRef}>
        <div className="loom-sway">
        <div className="stage" ref={stageRef}>
          <div className="rod" aria-hidden="true" />
          <canvas
            className="cloth"
            ref={clothRef}
            role="img"
            aria-label="A Jacquard chaddar being woven: a saffron and gold lotus medallion on indigo damask, a field of rosettes and lotuses, and SOLAPUR borders at both ends, finished with a knotted fringe."
          />
          <canvas className="glint" ref={glintRef} aria-hidden="true" />
          <canvas className="fx" ref={fxRef} aria-hidden="true" />
          <canvas className="shuttle" ref={shuttleRef} aria-hidden="true" />
          {/* source picture for the canvas: in the HTML so it downloads at once, at the size the screen needs */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={srcRef}
            className="loom-src"
            src={IMG.small}
            srcSet={`${IMG.small} 640w, ${IMG.full} 1120w`}
            sizes="(max-width: 520px) calc(100vw - 40px), 470px"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            decoding="async"
          />
        </div>
        </div>
      </div>
      <figcaption>
        Our lotus chaddar, a Jacquard damask: saffron and gold wefts float over the indigo warp wherever the pattern rises.
      </figcaption>
      <p className="loom-hint" ref={hintRef} aria-hidden="true">
        <span className="hint-hover">Run your cursor along the fringe</span>
        <span className="hint-touch">Swipe along the fringe</span>
      </p>
    </figure>
  );
}
