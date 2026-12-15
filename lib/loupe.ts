// The pick glass: a magnifier buyers use to count threads. Any woven canvas can register itself;
// hovering shows that spot of the weave enlarged in a gold-rimmed lens. By touch there are two ways: hold a cloth and
// the lens follows the finger, always clear of it; or, on the design sheet, a large lens docked above the picture.
import { YarnGlass, type YarnCloth } from "./glass";
import { type Cloth, dprCap, drawCells, setup } from "./weave";

// a canvas is either drawn cell by cell from a Cloth model, or shows a pre-rendered picture (w x h css px)
type Info = { cl: Cloth; cs: number } | { img: HTMLImageElement | HTMLCanvasElement; w: number; h: number; yarn?: boolean };
const reg = new Map<HTMLElement, Info>();
const ZOOM = 3.2;
const SIZE = 156;
/** The yarn glass is larger: wide on a desk, smaller on a phone. */
const yarnSize = () => (innerWidth < 760 ? 188 : 248);
let yarnCanvas: HTMLCanvasElement | null = null;
let yarn: YarnGlass | null | undefined;
type Point = { clientX: number; clientY: number };
let last: (() => void) | null = null;
let box: HTMLDivElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let dpr = 1;
let docked = false;

export const inspect = {
  set: (cv: HTMLElement, info: Info) => reg.set(cv, info),
  delete: (cv: HTMLElement) => reg.delete(cv),
};

/** Puts a catalogue cloth under the yarn glass (null takes it away). */
export function setYarn(cloth: YarnCloth | null) {
  if (cloth && yarn === undefined && yarnCanvas) yarn = YarnGlass.create(yarnCanvas);
  yarn?.set(cloth);
  if (cloth && last && box?.classList.contains("on")) last();
}

/** Dyes the yarn under the glass to a shade, or back to the cloth as shown. */
export function dyeYarn(hex: string | null) {
  yarn?.dye(hex);
  if (last && box?.classList.contains("on")) last();
}

export function hideLoupe() {
  last = null;
  if (docked && box && ctx) {
    docked = false;
    box.classList.remove("is-docked");
    ctx = setup(box.querySelector<HTMLCanvasElement>("canvas:not(.yarn)")!, SIZE, SIZE, dpr);
    box.style.removeProperty("--lens");
  }
  box?.classList.remove("on");
}

/**
 * The large lens for touch: fills `slot` with the cloth around (x, y), given as parts of the picture `cv` shows.
 * Returns how much of the picture's width and height is in it.
 */
export function dockLoupe(cv: HTMLElement, slot: HTMLElement, x: number, y: number, onSpan: (w: number, h: number) => void) {
  const draw = () => {
    const st = reg.get(cv);
    if (!box || !st || !("img" in st)) return;
    const r = slot.getBoundingClientRect(), size = Math.floor(Math.min(r.width, r.height)) - 12, canvas = box.querySelector<HTMLCanvasElement>("canvas:not(.yarn)")!;
    if (size < 40) return;
    if (!docked || box.style.getPropertyValue("--lens") !== `${size}px`) {
      docked = true;
      box.style.setProperty("--lens", `${size}px`);
      box.classList.add("is-docked");
      ctx = setup(canvas, size, size, dpr);
    }
    const live = !!(st.yarn && yarn?.ready);
    box.classList.toggle("is-yarn", live);
    const w = live ? yarn!.span(size) : Math.min(0.5, size / ZOOM / st.w);
    if (live) yarn!.draw(x, y, size, Math.min(devicePixelRatio || 1, 2));
    else {
      const iw = st.img instanceof HTMLImageElement ? st.img.naturalWidth : st.img.width, ih = st.img instanceof HTMLImageElement ? st.img.naturalHeight : st.img.height, sw = w * iw;
      ctx!.fillStyle = "#F4F5F9";
      ctx!.fillRect(0, 0, size, size);
      if (iw) ctx!.drawImage(st.img, x * iw - sw / 2, y * ih - sw / 2, sw, sw, 0, 0, size, size);
    }
    box.style.transform = `translate3d(${r.left + (r.width - size - 12) / 2}px, ${r.top + (r.height - size - 12) / 2}px, 0)`;
    box.classList.add("on");
    onSpan(w, (w * st.w) / st.h);
  };
  last = draw;
  draw();
}

export function mountLoupe(el: HTMLDivElement) {
  box = el;
  dpr = dprCap(2);
  ctx = setup(el.querySelector<HTMLCanvasElement>("canvas:not(.yarn)")!, SIZE, SIZE, dpr);
  yarnCanvas = el.querySelector(".yarn");
  yarn = undefined;
  const scrolled = () => {
    if (!docked) hideLoupe();
  };
  addEventListener("scroll", scrolled, { passive: true });
  return () => {
    removeEventListener("scroll", scrolled);
    box = null;
    yarnCanvas = null;
    yarn = undefined;
    ctx = null;
  };
}

function show(e: Point, cv: HTMLElement, touch: boolean) {
  const st = reg.get(cv);
  if (!box || !ctx || !st) {
    hideLoupe();
    return;
  }
  last = () => show(e, cv, touch);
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
    if (st.yarn && yarn?.ready) {
      const size = yarnSize();
      box.classList.add("is-yarn");
      yarn.draw(px / st.w, py / st.h, size, Math.min(devicePixelRatio || 1, 2));
      place(e, touch, size);
      return;
    }
    box.classList.remove("is-yarn");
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
  box.classList.remove("is-yarn");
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

function place(e: Point, touch: boolean, size = SIZE) {
  if (!box) return;
  const full = size + 20, clampX = (x: number) => Math.min(innerWidth - full - 8, Math.max(8, x)), clampY = (y: number) => Math.min(innerHeight - full - 8, Math.max(8, y));
  let lx = clampX(e.clientX - full / 2), ly = clampY(e.clientY - full / 2);
  if (touch) {
    // clear of the finger: above it, or beside it where there's no room above
    ly = clampY(e.clientY - full - 44);
    if (e.clientY - full - 44 < 8) lx = clampX(e.clientX > innerWidth / 2 ? e.clientX - full - 40 : e.clientX + 40);
  }
  box.style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
  box.classList.add("on");
}

const HOLD = 220; // ms a finger rests before the lens comes out; a quicker move is the page scrolling

/** Wires a woven canvas (or a picture's box) to the pick glass. Returns a cleanup function. */
export function attachLoupe(cv: HTMLElement, { touch = true } = {}) {
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") show(e, cv, false);
  };
  const leave = (e: PointerEvent) => {
    if (e.pointerType === "mouse") hideLoupe();
  };
  let from: Point | null = null, held = false, holdTimer = 0, hideTimer = 0;
  const start = (e: TouchEvent) => {
    clearTimeout(holdTimer);
    if (e.touches.length > 1) return end();
    const p = { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
    from = p;
    held = false;
    holdTimer = window.setTimeout(() => {
      held = true;
      clearTimeout(hideTimer);
      show(p, cv, true);
    }, HOLD);
  };
  const drag = (e: TouchEvent) => {
    const t = e.touches[0];
    if (held) {
      e.preventDefault(); // the finger is moving the lens, not the page
      show({ clientX: t.clientX, clientY: t.clientY }, cv, true);
    } else if (from && Math.hypot(t.clientX - from.clientX, t.clientY - from.clientY) > 10) {
      from = null;
      clearTimeout(holdTimer);
    }
  };
  const end = () => {
    clearTimeout(holdTimer);
    if (from && !held) show(from, cv, true); // a tap: the lens stays a moment
    if (from) hideTimer = window.setTimeout(hideLoupe, held ? 1200 : 2600);
    from = null;
    held = false;
  };
  const cancel = () => {
    clearTimeout(holdTimer);
    from = null;
    held = false;
  };
  const menu = (e: Event) => {
    if (held) e.preventDefault();
  };
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerleave", leave);
  if (touch) {
    cv.classList.add("holdable");
    cv.addEventListener("touchstart", start, { passive: true });
    cv.addEventListener("touchmove", drag, { passive: false });
    cv.addEventListener("touchend", end);
    cv.addEventListener("touchcancel", cancel);
    cv.addEventListener("contextmenu", menu);
  }
  return () => {
    clearTimeout(holdTimer);
    clearTimeout(hideTimer);
    cv.removeEventListener("pointermove", move);
    cv.removeEventListener("pointerleave", leave);
    cv.removeEventListener("touchstart", start);
    cv.removeEventListener("touchmove", drag);
    cv.removeEventListener("touchend", end);
    cv.removeEventListener("touchcancel", cancel);
    cv.removeEventListener("contextmenu", menu);
    reg.delete(cv);
  };
}
