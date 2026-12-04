// The pick glass: a magnifier buyers use to count threads. Any woven canvas can register itself;
// hovering (or tapping) it shows that spot of the weave enlarged in a gold-rimmed lens.
import { type Cloth, dprCap, drawCells, setup } from "./weave";

// a canvas is either drawn cell by cell from a Cloth model, or shows a pre-rendered picture (w x h css px)
type Info = { cl: Cloth; cs: number } | { img: HTMLImageElement | HTMLCanvasElement; w: number; h: number };
const reg = new Map<HTMLElement, Info>();
const ZOOM = 3.2;
const SIZE = 156;
let box: HTMLDivElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let dpr = 1;
let hideTimer = 0;

export const inspect = {
  set: (cv: HTMLElement, info: Info) => reg.set(cv, info),
  delete: (cv: HTMLElement) => reg.delete(cv),
};

export function hideLoupe() {
  box?.classList.remove("on");
}

export function mountLoupe(el: HTMLDivElement) {
  box = el;
  dpr = dprCap(2);
  ctx = setup(el.querySelector("canvas")!, SIZE, SIZE, dpr);
  addEventListener("scroll", hideLoupe, { passive: true });
  return () => {
    removeEventListener("scroll", hideLoupe);
    box = null;
    ctx = null;
  };
}

function show(e: PointerEvent, cv: HTMLElement, touch: boolean) {
  const st = reg.get(cv);
  if (!box || !ctx || !st) {
    hideLoupe();
    return;
  }
  const r = cv.getBoundingClientRect();
  // the canvas may be swinging or tilted: map the pointer back into cloth coordinates
  const sx = cv.offsetWidth ? r.width / cv.offsetWidth : 1;
  const sy = cv.offsetHeight ? r.height / cv.offsetHeight : 1;
  const px = (e.clientX - r.left) / sx, py = (e.clientY - r.top) / sy;
  if ("img" in st) {
    if (px < 0 || py < 0 || px > st.w || py > st.h) {
      hideLoupe();
      return;
    }
    const k = (st.img instanceof HTMLImageElement ? st.img.naturalWidth : st.img.width) / st.w, sw = (SIZE / ZOOM) * k;
    ctx.fillStyle = "#F4F5F9";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(st.img, px * k - sw / 2, py * k - sw / 2, sw, sw, 0, 0, SIZE, SIZE);
    place(e, touch);
    return;
  }
  if (px < 0 || py < 0 || px > st.cl.cols * st.cs || py > st.cl.rows * st.cs) {
    hideLoupe();
    return;
  }
  const m = Math.max(st.cs * 2.6, 19), P = Math.round(m * dpr), half = SIZE / 2;
  const ccol = px / st.cs, crow = py / st.cs, ox = half - ccol * m, oy = half - crow * m;
  ctx.fillStyle = "#F4F5F9";
  ctx.fillRect(0, 0, SIZE, SIZE);
  drawCells(
    ctx, st.cl, m, P,
    Math.floor(crow - half / m) - 1, Math.ceil(crow + half / m) + 1,
    Math.floor(ccol - half / m) - 1, Math.ceil(ccol + half / m) + 1,
    ox, oy,
  );
  place(e, touch);
}

function place(e: PointerEvent, touch: boolean) {
  if (!box) return;
  const lx = Math.min(innerWidth - SIZE - 28, Math.max(8, e.clientX - 88));
  const ly = Math.min(innerHeight - SIZE - 28, Math.max(8, e.clientY - 88 - (touch ? 132 : 0)));
  box.style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
  box.classList.add("on");
}

/** Wires a woven canvas (or a picture's box) to the pick glass. Returns a cleanup function. */
export function attachLoupe(cv: HTMLElement) {
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") show(e, cv, false);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") hideLoupe();
  };
  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse") return;
    show(e, cv, true);
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideLoupe, 1800);
  };
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerleave", leave);
  cv.addEventListener("pointerdown", down);
  return () => {
    cv.removeEventListener("pointermove", move);
    cv.removeEventListener("pointerleave", leave);
    cv.removeEventListener("pointerdown", down);
    reg.delete(cv);
  };
}
