// One requestAnimationFrame loop shared by every canvas on the page.
// A task returns true while it needs more frames; when none do, the loop sleeps until kick().

export type Task = (dt: number, now: number) => boolean;

const tasks = new Set<Task>();
let running = false;
let last = 0;

function loop(now: number) {
  const dt = Math.min(50, last ? now - last : 16);
  last = now;
  let active = false;
  for (const fn of tasks) if (fn(dt, now)) active = true;
  if (active) requestAnimationFrame(loop);
  else {
    running = false;
    last = 0;
  }
}

export function kick() {
  if (running || !tasks.size || typeof window === "undefined") return;
  running = true;
  last = 0;
  requestAnimationFrame(loop);
}

/** Wakes the loop after `ms` (for tasks that idle between bursts, like a glint that comes round every few seconds). */
export function wakeIn(ms: number) {
  if (typeof window === "undefined") return;
  window.setTimeout(kick, Math.max(0, ms));
}

export function addTask(fn: Task) {
  tasks.add(fn);
  kick();
  return () => {
    tasks.delete(fn);
  };
}

/** Calls back with true/false as an element scrolls in and out of view. */
export function watchVisible(el: Element, cb: (visible: boolean) => void, rootMargin = "0px", threshold = 0) {
  if (!("IntersectionObserver" in window)) {
    cb(true);
    return () => {};
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { rootMargin, threshold });
  io.observe(el);
  return () => io.disconnect();
}

/** Calls back when an element's width changes (not on every height change, which mobile address bars cause). */
export function watchWidth(el: Element, cb: () => void) {
  let w = Math.round(el.getBoundingClientRect().width);
  let t = 0;
  const ro = new ResizeObserver(() => {
    const nw = Math.round(el.getBoundingClientRect().width);
    if (nw === w) return;
    w = nw;
    clearTimeout(t);
    t = window.setTimeout(cb, 140);
  });
  ro.observe(el);
  return () => {
    clearTimeout(t);
    ro.disconnect();
  };
}
