// The weaving engine. Every cloth on the site is drawn thread by thread on canvas:
// a cloth is a grid of cells, and each cell shows either the warp (lifted) or the weft.
// Browser-only: call these from effects, never at module load.
import { LOTUS } from "./lotus";

export type Kind = "weave" | "pile";
export interface Cloth {
  cols: number;
  rows: number;
  ground: string;
  noSink?: boolean;
  kind: (r: number) => Kind;
  warp: (c: number) => string;
  weft: (r: number, c: number) => string;
  lift: (r: number, c: number) => boolean;
  pile?: (r: number, c: number) => string;
  /** which visible threads catch the light: 0 matt, 1 cotton, 2 zari */
  glint?: (r: number, c: number) => number;
}

export const dprCap = (cap = 2) => Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, cap);
export const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- colour ---------- */
const hex2 = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a: number[]) =>
  "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const mix = (h: string, t: number) => toHex(hex2(h).map((v) => (t < 0 ? v * (1 + t) : v + (255 - v) * t)));
/** linear blend between two hex colours */
export const blend = (a: string, b: string, t: number) => {
  const A = hex2(a), B = hex2(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
};
export const pick = <T>(a: readonly T[], n: number): T => a[((n % a.length) + a.length) % a.length];
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

/* ---------- thread sprites ---------- */
const cache = new Map<string, HTMLCanvasElement>();
const blank = (P: number) => {
  const s = document.createElement("canvas");
  s.width = s.height = P;
  return s;
};
export function threadSprite(color: string, orient: "v" | "h", ends: number, P: number) {
  const key = color + orient + ends + "|" + P;
  let s = cache.get(key);
  if (s) return s;
  s = blank(P);
  const x = s.getContext("2d")!;
  let e = ends;
  if (orient === "h") {
    x.translate(P, 0);
    x.rotate(Math.PI / 2);
    e = ((ends & 1) << 1) | ((ends & 2) >> 1);
  }
  const g = P * 0.11, w = P - 2 * g, rad = w / 2;
  const t = e & 1 ? g * 0.5 : -1, b = e & 2 ? P - g * 0.5 : P + 1;
  x.beginPath();
  if (x.roundRect) x.roundRect(g, t, w, b - t, [e & 1 ? rad : 0, e & 1 ? rad : 0, e & 2 ? rad : 0, e & 2 ? rad : 0]);
  else x.rect(g, t, w, b - t);
  const gr = x.createLinearGradient(g, 0, P - g, 0);
  gr.addColorStop(0, mix(color, -0.55));
  gr.addColorStop(0.3, mix(color, -0.02));
  gr.addColorStop(0.47, mix(color, 0.24));
  gr.addColorStop(0.64, mix(color, 0.04));
  gr.addColorStop(1, mix(color, -0.5));
  x.fillStyle = gr;
  x.fill();
  x.save();
  x.clip();
  if (P >= 8) {
    x.strokeStyle = "rgba(255,255,255,.12)";
    x.lineWidth = Math.max(0.6, P * 0.045);
    for (let yy = -P; yy < 2 * P; yy += P * 0.38) {
      x.beginPath();
      x.moveTo(g, yy + w * 0.6);
      x.lineTo(P - g, yy);
      x.stroke();
    }
  }
  for (const [bit, y0, y1] of [[1, 0, P * 0.5], [2, P, P * 0.5]] as const) {
    if (!(e & bit)) continue;
    const sg = x.createLinearGradient(0, y0, 0, y1);
    sg.addColorStop(0, "rgba(6,10,36,.5)");
    sg.addColorStop(1, "rgba(6,10,36,0)");
    x.fillStyle = sg;
    x.fillRect(0, Math.min(y0, y1), P, P * 0.5);
  }
  x.restore();
  cache.set(key, s);
  return s;
}
export function loopSprite(color: string, P: number) {
  const key = "L" + color + P;
  let s = cache.get(key);
  if (s) return s;
  s = blank(P);
  const x = s.getContext("2d")!, c = P / 2;
  const gr = x.createRadialGradient(c - P * 0.16, c - P * 0.2, P * 0.04, c, c, P * 0.55);
  gr.addColorStop(0, mix(color, 0.6));
  gr.addColorStop(0.5, color);
  gr.addColorStop(1, mix(color, -0.34));
  x.fillStyle = gr;
  x.beginPath();
  x.ellipse(c, c, P * 0.48, P * 0.46, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = mix(color, -0.3);
  x.beginPath();
  x.ellipse(c + P * 0.05, c + P * 0.1, P * 0.14, P * 0.08, -0.4, 0, Math.PI * 2);
  x.fill();
  cache.set(key, s);
  return s;
}

/* ---------- cloth rendering ---------- */
const sunkCache = new Map<string, string>();
const sunk = (c: string) => {
  let v = sunkCache.get(c);
  if (!v) {
    v = mix(c, -0.42);
    sunkCache.set(c, v);
  }
  return v;
}; // a binding point mostly hidden under the warp

export function drawCells(
  x: CanvasRenderingContext2D, cl: Cloth, cs: number, P: number,
  r0: number, r1: number, c0: number, c1: number, ox = 0, oy = 0,
) {
  r0 = Math.max(0, r0); r1 = Math.min(cl.rows - 1, r1);
  c0 = Math.max(0, c0); c1 = Math.min(cl.cols - 1, c1);
  if (r1 < r0 || c1 < c0) return;
  x.fillStyle = cl.ground;
  x.fillRect(ox + c0 * cs, oy + r0 * cs, (c1 - c0 + 1) * cs, (r1 - r0 + 1) * cs);
  const L = (r: number, c: number) =>
    r < 0 || r >= cl.rows || c < 0 || c >= cl.cols || cl.kind(r) !== "weave" ? null : cl.lift(r, c);
  const LP = Math.round(P * 1.18), ls = cs * 1.18, lo = cs * 0.09;
  for (let r = r0; r <= r1; r++) {
    const pile = cl.kind(r) === "pile";
    for (let c = c0; c <= c1; c++) {
      const px = ox + c * cs, py = oy + r * cs;
      if (pile && cl.pile) {
        const sh = r % 2 ? cs * 0.5 : 0;
        x.drawImage(loopSprite(cl.pile(r, c), LP), px - sh - lo, py - lo, ls, ls);
        if (sh && c === c1) x.drawImage(loopSprite(cl.pile(r, c + 1), LP), px + cs - sh - lo, py - lo, ls, ls);
        continue;
      }
      if (cl.lift(r, c)) {
        const e = (L(r - 1, c) === true ? 0 : 1) | (L(r + 1, c) === true ? 0 : 2);
        x.drawImage(threadSprite(cl.warp(c), "v", e, P), px, py, cs, cs);
      } else {
        const col = cl.weft(r, c), same = (cc: number) => L(r, cc) === false && cl.weft(r, cc) === col;
        const e = (same(c - 1) ? 0 : 1) | (same(c + 1) ? 0 : 2);
        x.drawImage(threadSprite(e === 3 && !cl.noSink ? sunk(col) : col, "h", e, P), px, py, cs, cs);
      }
    }
  }
}

export function setup(cv: HTMLCanvasElement, w: number, h: number, dpr: number) {
  cv.width = Math.max(1, Math.round(w * dpr));
  cv.height = Math.max(1, Math.round(h * dpr));
  cv.style.width = w + "px";
  cv.style.height = h + "px";
  const x = cv.getContext("2d")!;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return x;
}
export const cellSize = (avail: number, cols: number, dpr: number, min = 3) =>
  Math.max(min * dpr, Math.floor((avail * dpr) / cols)) / dpr;

/* ---------- palettes ---------- */
export interface Palette {
  warp: string[];
  gold: string[];
  madder: string;
  cotton: string;
  weftInk: string;
  gap: string;
}
export const INK: Palette = {
  warp: ["#2B3B88", "#283884", "#2F408F", "#27367F", "#2D3D8B", "#2A3986"],
  gold: ["#C99B3F", "#C3953A", "#D0A448", "#C1923A"],
  madder: "#A13E35",
  cotton: "#E9ECF4",
  weftInk: "#1F2B68",
  gap: "#10173F",
};

/* ---------- weave structures ---------- */
const LIFT = [
  (r: number, c: number) => (c * 3 + r) % 8 !== 0, // 8-end warp-faced satin: the ground, sparse binding points
  (r: number, c: number) => (c * 3 + r) % 8 === 0, // 8-end weft-faced satin: the figure
  (r: number, c: number) => (c + r) % 4 === 0, //     weft-faced twill: shaded figure
];
function chain(y: number, c: number) {
  // two-thread-wide diamond chain, period 8
  const z = (k: number) => Math.abs((((k + 4) % 8) + 8) % 8 - 4);
  return y === z(c) || y === z(c - 1) || y === 4 - z(c) || y === 4 - z(c - 1);
}
function borderCode(rb: number, c: number) {
  if (rb <= 1) return 1;
  if (rb >= 3 && rb <= 7) return chain(rb - 3, c) ? 1 : 0;
  return rb === 9 ? 1 : 0;
}
function damask(
  o: { cols: number; rows: number; top?: number; bottom?: number; motif: (r: number, c: number) => number },
  pal: Palette,
): Cloth {
  const { cols, rows, top = 0, bottom = 0, motif } = o;
  const m: Uint8Array[] = [], weft: string[] = [], border: boolean[] = [];
  for (let r = 0; r < rows; r++) {
    const rb = r < top ? r : r >= rows - bottom ? rows - 1 - r : -1;
    const row = new Uint8Array(cols);
    for (let c = 0; c < cols; c++) row[c] = rb >= 0 ? borderCode(rb, c) : motif(r, c);
    m.push(row);
    border.push(rb >= 0 && rb <= 1);
    weft.push(rb >= 0 && rb <= 1 ? pal.madder : pick(pal.gold, r * 5));
  }
  return {
    cols, rows, ground: pal.gap, kind: () => "weave",
    warp: (c) => pick(pal.warp, c * 7 + (c >> 2)),
    weft: (r) => weft[r],
    lift: (r, c) => LIFT[m[r][c]](r, c),
    glint: (r, c) => (!border[r] && !LIFT[m[r][c]](r, c) ? 2 : 0),
  };
}

function unpack(b64: string, rows: number, cols: number) {
  const s = atob(b64);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const i = r * cols + c;
      return (s.charCodeAt(i >> 3) >> (i & 7)) & 1;
    }),
  );
}

/** The hero chaddar: our lotus as a two-weft damask between madder and gold borders. */
export function heroCloth(): Cloth {
  const cols = 103, rows = 141, B = 18, MR = LOTUS.rows, LT = 70 - MR / 2, mid = 51;
  const lot = { fill: unpack(LOTUS.fill, MR, cols), white: unpack(LOTUS.white, MR, cols), gold: unpack(LOTUS.gold, MR, cols) };
  const TONE = ["#3A4B98", "#384996", "#3C4D9B"], WHITE = ["#F3F4F9", "#ECEEF5", "#F6F7FB"];
  const u = (k: number) => ((((k - mid + 6) % 12) + 12) % 12), z = (k: number) => Math.abs(u(k) - 6);
  const chainAt = (y: number, c: number) => y === z(c) || y === 6 - z(c) || y === z(c - 1) || y === 6 - z(c - 1);
  const border = (rb: number, c: number) => {
    if (rb <= 1 || rb === 15 || rb === 16) return 3; // madder
    if (rb === 3 || rb === 13) return 2; //               gold stripe
    if (rb >= 5 && rb <= 11) {
      const y = rb - 5;
      if (chainAt(y, c)) return 2; //                     diamond chain
      if (y === 3 && (z(c) === 0 || z(c) === 6)) return 1; // cotton eye in each diamond
    }
    return 0;
  };
  const butis: [number, number][] = [];
  for (const br of [28, rows - 1 - 28]) for (const bc of [11, 31, 51, 71, 91]) butis.push([br, bc]);
  const code: Uint8Array[] = [];
  for (let r = 0; r < rows; r++) {
    const rb = r < B ? r : r >= rows - B ? rows - 1 - r : -1, row = new Uint8Array(cols);
    for (let c = 0; c < cols; c++) {
      let v = 0;
      if (rb >= 0) v = border(rb, c);
      else {
        const lr = r - LT;
        if (lr >= 0 && lr < MR) v = lot.gold[lr][c] ? 2 : lot.white[lr][c] ? 1 : lot.fill[lr][c] ? 4 : 0;
        if (!v)
          for (const [br, bc] of butis) {
            const d = Math.abs(r - br) + Math.abs(c - bc);
            if (d === 0) v = 1;
            else if (d === 2 || d === 3) v = 2;
          }
      }
      row[c] = v;
    }
    code.push(row);
  }
  const lift = (r: number, c: number) => LIFT[code[r][c] === 0 ? 0 : 1](r, c);
  return {
    cols, rows, ground: INK.gap, noSink: true, kind: () => "weave",
    warp: (c) => pick(INK.warp, c * 7 + (c >> 2)),
    weft: (r, c) => {
      const v = code[r][c];
      return v === 0 ? INK.weftInk : v === 1 ? pick(WHITE, r) : v === 2 ? pick(INK.gold, r * 5) : v === 3 ? INK.madder : pick(TONE, r);
    },
    lift,
    glint: (r, c) => {
      const v = code[r][c];
      return (v === 1 || v === 2) && !lift(r, c) ? v : 0;
    },
  };
}

/* ---------- product cloths, each in a choice of colourways ---------- */
export interface Colourway<T> { id: string; name: string; swatch: [string, string]; pal: T }

export const JACQUARD_WAYS: Colourway<Palette>[] = [
  { id: "indigo", name: "Indigo and gold", swatch: ["#2B3B88", "#C99B3F"], pal: INK },
  {
    id: "madder", name: "Madder and gold", swatch: ["#8E2F2A", "#D0A448"],
    pal: { warp: ["#8E2F2A", "#8A2C27", "#95332D", "#872A26", "#912F2B", "#8C2E29"], gold: ["#D3A649", "#CB9D40", "#D8AE55", "#C79A3F"], madder: "#26357A", cotton: "#F1E9DC", weftInk: "#6E1F1B", gap: "#3A0F0D" },
  },
  {
    id: "bottle", name: "Bottle green and cream", swatch: ["#1F5A4A", "#EDE3C8"],
    pal: { warp: ["#1F5A4A", "#1D5646", "#22604F", "#1C5344", "#205C4C", "#1E5848"], gold: ["#EDE3C8", "#E6DABB", "#F2E9D2", "#E3D6B5"], madder: "#B8862B", cotton: "#F2EEE2", weftInk: "#17463A", gap: "#0B2A22" },
  },
  {
    id: "charcoal", name: "Charcoal and silver", swatch: ["#3B3F4A", "#C9CDD6"],
    pal: { warp: ["#3B3F4A", "#383C47", "#3F434E", "#363A44", "#3D414C", "#3A3E49"], gold: ["#CDD1DA", "#C3C8D2", "#D7DBE3", "#BFC4CE"], madder: "#7A2E3A", cotton: "#EEF0F4", weftInk: "#2C2F37", gap: "#15171C" },
  },
];

export function jacquardCloth(pal: Palette): Cloth {
  // lozenges on a half-drop: a ring with a shaded centre, small shaded diamonds between
  const m16 = (a: number) => ((a % 16) + 16) % 16;
  return damask({
    cols: 48, rows: 40, bottom: 12,
    motif: (r, c) => {
      const d = Math.abs(m16(c) - 8) + Math.abs(m16(r) - 8);
      if (d >= 4 && d <= 6) return 1;
      if (d <= 1) return 2;
      const d2 = Math.abs(m16(c + 8) - 8) + Math.abs(m16(r + 8) - 8);
      return d2 <= 2 ? 2 : 0;
    },
  }, pal);
}

export interface TerryPalette { piles: string[]; ground: string; warp: string; band: string; gold: string[] }
export const TERRY_WAYS: Colourway<TerryPalette>[] = [
  { id: "white", name: "Hotel white", swatch: ["#F3F5FA", "#2B3B88"], pal: { piles: ["#F3F5FA", "#EAEDF5", "#EEF1F7", "#E5E8F1"], ground: "#AEB5CB", warp: "#E9ECF4", band: "#2B3B88", gold: INK.gold } },
  { id: "sand", name: "Sand", swatch: ["#E9DCC3", "#8A5A2B"], pal: { piles: ["#EFE4CF", "#E8DBC2", "#F3EADA", "#E2D3B6"], ground: "#B5A486", warp: "#F2EADB", band: "#8A5A2B", gold: INK.gold } },
  { id: "slate", name: "Slate grey", swatch: ["#B9BFCB", "#2E3442"], pal: { piles: ["#C3C8D3", "#B9BFCB", "#CBD0DA", "#B1B7C4"], ground: "#79808F", warp: "#DADDE4", band: "#2E3442", gold: ["#CDD1DA", "#C3C8D2", "#D7DBE3", "#BFC4CE"] } },
  { id: "navy", name: "Navy", swatch: ["#2E3B6E", "#C99B3F"], pal: { piles: ["#33407A", "#2E3B6E", "#37457F", "#2A3666"], ground: "#141B45", warp: "#3A478A", band: "#E9ECF4", gold: INK.gold } },
];

export function terryCloth(tp: TerryPalette): Cloth {
  const b0 = 29, b1 = 38;
  return {
    cols: 48, rows: 45, ground: tp.ground,
    kind: (r) => (r >= b0 && r <= b1 ? "weave" : "pile"),
    warp: () => tp.warp,
    weft: (r) => (r === b0 || r === b1 ? tp.warp : r === b0 + 1 || r === b1 - 1 ? pick(tp.gold, r) : tp.band),
    lift: (r, c) => {
      if (r === b0 || r === b1) return (r + c) % 2 === 0;
      if (r >= b0 + 3 && r <= b0 + 6) {
        const y = r - b0 - 3, z = Math.abs(((c + 3) % 6) - 3);
        if (y === z || y === 3 - z) return true;
      }
      return (c + r) % 4 === 0;
    },
    pile: (r, c) => tp.piles[Math.floor(hash(r * 131 + c) * tp.piles.length)],
  };
}

export interface PattaPalette { stripes: [string, string, string, string]; weft: string; ground: string }
export const PATTA_WAYS: Colourway<PattaPalette>[] = [
  { id: "market", name: "Indigo market", swatch: ["#2B3B88", "#A13E35"], pal: { stripes: ["#2B3B88", "#E9ECF4", "#A13E35", "#C99B3F"], weft: "#1F2B68", ground: "#141B45" } },
  { id: "solapur", name: "Red and green", swatch: ["#A13E35", "#2F6B4F"], pal: { stripes: ["#A13E35", "#F1ECE2", "#2F6B4F", "#C99B3F"], weft: "#6E1F1B", ground: "#2A0E0C" } },
  { id: "earth", name: "Earth", swatch: ["#B07A2A", "#5A3A22"], pal: { stripes: ["#B07A2A", "#EDE3C8", "#5A3A22", "#2B3B88"], weft: "#4A2E18", ground: "#24150A" } },
  { id: "sea", name: "Sea", swatch: ["#1F6E78", "#1B2A5E"], pal: { stripes: ["#1F6E78", "#F1F4F8", "#1B2A5E", "#D8C59E"], weft: "#123F45", ground: "#0A2226" } },
];

export function pattaCloth(pp: PattaPalette): Cloth {
  const seq = [0, 0, 0, 0, 0, 1, 2, 2, 2, 1, 0, 0, 3];
  const lift = (r: number, c: number) => (((c - r) % 3) + 3) % 3 !== 0;
  return {
    cols: 48, rows: 40, ground: pp.ground, kind: () => "weave",
    warp: (c) => pp.stripes[seq[c % seq.length]],
    weft: () => pp.weft,
    lift,
    glint: (r, c) => (lift(r, c) && seq[c % seq.length] === 3 ? 2 : 0),
  };
}

/** A chaddar border: madder, gold, a diamond chain, gold, madder. */
export function bandCloth(cols: number, pal: Palette = INK): Cloth {
  const code = (r: number) => (r <= 1 || r >= 13 ? "m" : r === 3 || r === 11 ? "g" : r >= 5 && r <= 9 ? "d" : "0");
  const lift = (r: number, c: number) => {
    const k = code(r);
    if (k === "m" || k === "g") return LIFT[1](r, c);
    if (k === "d") return LIFT[chain(r - 5, c) ? 1 : 0](r, c);
    return LIFT[0](r, c);
  };
  return {
    cols, rows: 15, ground: pal.gap, kind: () => "weave",
    warp: (c) => pick(pal.warp, c * 7 + (c >> 2)),
    weft: (r) => (code(r) === "m" ? pal.madder : pick(pal.gold, r)),
    lift,
    glint: (r, c) => (code(r) !== "m" && !lift(r, c) ? 2 : 0),
  };
}

/** A mask of every thread that catches light, used to make the zari glint run over gold only. */
export function glintMask(cl: Cloth, cs: number, dpr: number) {
  const W = cl.cols * cs, H = cl.rows * cs;
  const cv = document.createElement("canvas");
  const x = setup(cv, W, H, dpr);
  const inset = cs * 0.14;
  for (let r = 0; r < cl.rows; r++)
    for (let c = 0; c < cl.cols; c++) {
      const g = cl.glint ? cl.glint(r, c) : 0;
      if (!g) continue;
      x.fillStyle = g === 2 ? "#fff" : "rgba(255,255,255,.55)";
      x.fillRect(c * cs + inset, r * cs + inset * 0.5, cs - 2 * inset, cs - inset);
    }
  return cv;
}

/* ---------- loose warp ends below a swatch ---------- */
export function drawLooseEnds(x: CanvasRenderingContext2D, cl: Cloth, cs: number, y0: number, F: number) {
  x.lineCap = "round";
  for (let c = 0; c < cl.cols; c++) {
    const col = cl.warp(c), cx = c * cs + cs / 2, len = F * (0.72 + 0.28 * hash(c + 7)), sway = (hash(c * 3.1) - 0.5) * cs * 1.4;
    x.beginPath();
    x.moveTo(cx, y0 - 1);
    x.quadraticCurveTo(cx + sway * 0.3, y0 + len * 0.6, cx + sway, y0 + len);
    x.strokeStyle = mix(col, -0.15);
    x.lineWidth = cs * 0.46;
    x.stroke();
    x.strokeStyle = mix(col, 0.28);
    x.lineWidth = cs * 0.14;
    x.stroke();
  }
}

/** Bare warp threads where the cloth hasn't been woven yet. */
export function drawBareWarp(x: CanvasRenderingContext2D, cl: Cloth, cs: number, fromRow: number) {
  const H = cl.rows * cs;
  x.clearRect(0, fromRow * cs, cl.cols * cs, H - fromRow * cs);
  for (let c = 0; c < cl.cols; c++) {
    const gx = c * cs + cs * 0.29, gw = cs * 0.42, g = x.createLinearGradient(gx, 0, gx + gw, 0), col = cl.warp(c);
    g.addColorStop(0, mix(col, -0.4));
    g.addColorStop(0.5, mix(col, 0.2));
    g.addColorStop(1, mix(col, -0.4));
    x.fillStyle = g;
    x.fillRect(gx, fromRow * cs, gw, H - fromRow * cs);
  }
}

/* ---------- knotted fringe ---------- */
export interface Fringe {
  draw: (x: CanvasRenderingContext2D, tie: number) => void;
  rest: () => boolean;
  impulse: (px: number, vx: number) => void;
  step: (dt: number) => boolean;
}
export function makeFringe(xs: number[], y0: number, L: number, group: number, color: string, lw: number): Fringe {
  const T: { i0: number; i1: number; cx: number; th: number; om: number }[] = [];
  for (let i = 0; i < xs.length; i += group) {
    const i1 = Math.min(xs.length - 1, i + group - 1);
    T.push({ i0: i, i1, cx: (xs[i] + xs[i1]) / 2, th: 0, om: 0 });
  }
  const hi = mix(color, 0.38);
  return {
    draw(x, tie) {
      x.lineCap = "round";
      for (const t of T) {
        const n = t.i1 - t.i0 + 1, ky = y0 + 5 + 7 * tie, s = Math.sin(t.th);
        x.beginPath();
        for (let i = t.i0; i <= t.i1; i++) {
          const sx = xs[i], k = i - t.i0 - (n - 1) / 2;
          const kx = sx + (t.cx + k * lw * 0.5 - sx) * tie;
          const len = L - 12 - Math.abs(k) * 1.5;
          const ex = t.cx + k * lw * 0.95 + s * len, ey = ky + Math.cos(t.th) * len;
          const fx = sx + (ex - sx) * tie, fy = y0 + L + (ey - (y0 + L)) * tie;
          x.moveTo(sx, y0 - 1);
          x.lineTo(kx, ky);
          x.quadraticCurveTo(kx + s * len * 0.3 * tie, ky + (fy - ky) * 0.55, fx, fy);
        }
        x.strokeStyle = color;
        x.lineWidth = lw;
        x.stroke();
        x.globalAlpha = 0.4;
        x.strokeStyle = hi;
        x.lineWidth = lw * 0.34;
        x.stroke();
        x.globalAlpha = 1;
        if (tie > 0.05) {
          x.globalAlpha = Math.min(1, tie * 1.4);
          const kg = x.createRadialGradient(t.cx - 1, ky - 1.5, 0.5, t.cx, ky, n * lw * 0.5 + 2);
          kg.addColorStop(0, "#F6E2A4");
          kg.addColorStop(0.55, "#C49237");
          kg.addColorStop(1, "#7A5612");
          x.fillStyle = kg;
          x.beginPath();
          x.ellipse(t.cx, ky, n * lw * 0.42 + 1.2, lw * 0.9 + 1.4, 0, 0, Math.PI * 2);
          x.fill();
          x.globalAlpha = 1;
        }
      }
    },
    rest() {
      for (const t of T) if (t.th !== 0 || t.om !== 0) return false;
      return true;
    },
    impulse(px, vx) {
      for (const t of T) {
        const d = Math.abs(px - t.cx);
        if (d < 84) {
          t.om += vx * 1.5 * (1 - d / 84);
          t.om = Math.max(-4, Math.min(4, t.om));
        }
      }
    },
    step(dt) {
      let active = false;
      for (const t of T) {
        t.om += (-46 * t.th - 3.4 * t.om) * dt;
        t.th += t.om * dt;
        if (Math.abs(t.th) > 0.0015 || Math.abs(t.om) > 0.0015) active = true;
        else { t.th = 0; t.om = 0; }
      }
      return active;
    },
  };
}

/* ---------- the shuttle ---------- */
export function drawShuttle(x: CanvasRenderingContext2D, sx: number, sy: number, fromX: number, scale = 1) {
  // the newly laid weft, not yet beaten in
  x.strokeStyle = "rgba(214,172,84,.95)";
  x.lineWidth = 1.3;
  x.beginPath();
  x.moveTo(fromX, sy - 2);
  x.lineTo(sx, sy - 2);
  x.stroke();
  x.save();
  x.translate(sx, sy);
  x.scale(scale, scale);
  const l = 58, h = 12;
  x.fillStyle = "rgba(16,23,63,.22)";
  x.beginPath();
  x.ellipse(0, 6, l * 0.46, 3.5, 0, 0, Math.PI * 2);
  x.fill();
  x.beginPath();
  x.moveTo(-l / 2, 0);
  x.quadraticCurveTo(-l * 0.3, -h * 0.62, 0, -h / 2);
  x.quadraticCurveTo(l * 0.3, -h * 0.62, l / 2, 0);
  x.quadraticCurveTo(l * 0.3, h * 0.62, 0, h / 2);
  x.quadraticCurveTo(-l * 0.3, h * 0.62, -l / 2, 0);
  const wg = x.createLinearGradient(0, -h / 2, 0, h / 2);
  wg.addColorStop(0, "#D49A57");
  wg.addColorStop(0.45, "#9A6530");
  wg.addColorStop(1, "#5C3815");
  x.fillStyle = wg;
  x.fill();
  x.fillStyle = "#3A220B";
  x.beginPath();
  if (x.roundRect) x.roundRect(-15, -3.2, 30, 6.4, 3.2); else x.rect(-15, -3.2, 30, 6.4);
  x.fill();
  const pg = x.createLinearGradient(0, -2.4, 0, 2.4);
  pg.addColorStop(0, "#F1D594");
  pg.addColorStop(1, "#A9792A");
  x.fillStyle = pg;
  x.beginPath();
  if (x.roundRect) x.roundRect(-12, -2.2, 24, 4.4, 2.2); else x.rect(-12, -2.2, 24, 4.4);
  x.fill();
  x.fillStyle = "#D7DAE4";
  x.beginPath(); x.moveTo(-l / 2 - 3, 0); x.lineTo(-l / 2 + 7, -2.6); x.lineTo(-l / 2 + 7, 2.6); x.fill();
  x.beginPath(); x.moveTo(l / 2 + 3, 0); x.lineTo(l / 2 - 7, -2.6); x.lineTo(l / 2 - 7, 2.6); x.fill();
  x.restore();
}

/* ---------- the loom: weaves a cloth onto a canvas, a band of picks per shuttle pass ---------- */
export interface WeaveOpts { band?: number; pass?: number; wait?: number; startRow?: number; overshoot?: number }
export class Weaver {
  row: number;
  dir = 1;
  passT = 0;
  lastCol = 0;
  wait: number;
  done: boolean;
  shuttleX = -9999;
  readonly W: number;
  readonly Hc: number;
  readonly band: number;
  readonly pass: number;
  readonly over: number;
  constructor(
    readonly cl: Cloth, readonly cx: CanvasRenderingContext2D, readonly cs: number, readonly P: number, o: WeaveOpts = {},
  ) {
    this.band = o.band ?? 6;
    this.pass = o.pass ?? 320;
    this.wait = o.wait ?? 0;
    this.over = o.overshoot ?? 36;
    this.W = cl.cols * cs;
    this.Hc = cl.rows * cs;
    const start = Math.max(0, Math.min(cl.rows, o.startRow ?? 0));
    this.row = start;
    this.done = start >= cl.rows;
    cx.clearRect(0, 0, this.W, this.Hc);
    if (start > 0) drawCells(cx, cl, cs, P, 0, start - 1, 0, cl.cols - 1);
    if (!this.done) drawBareWarp(cx, cl, cs, start);
  }
  /** advance the loom; returns true while there is weaving left */
  step(dt: number) {
    if (this.done) return false;
    if (this.wait > 0) { this.wait -= dt; return true; }
    const cl = this.cl;
    this.passT += dt / this.pass;
    const p = Math.min(1, this.passT), e = ease(p);
    const travel = -this.over + e * (this.W + 2 * this.over);
    this.shuttleX = this.dir > 0 ? travel : this.W - travel;
    const covered = Math.max(0, Math.min(cl.cols, Math.floor(travel / this.cs)));
    if (covered > this.lastCol) {
      const a = this.lastCol, b = covered - 1;
      const [c0, c1] = this.dir > 0 ? [a, b] : [cl.cols - 1 - b, cl.cols - 1 - a];
      drawCells(this.cx, cl, this.cs, this.P, this.row, this.row + this.band - 1, c0, c1);
      this.lastCol = covered;
    }
    if (p >= 1) {
      if (this.lastCol < cl.cols) {
        const [c0, c1] = this.dir > 0 ? [this.lastCol, cl.cols - 1] : [0, cl.cols - 1 - this.lastCol];
        drawCells(this.cx, cl, this.cs, this.P, this.row, this.row + this.band - 1, c0, c1);
      }
      this.row += this.band;
      this.dir *= -1;
      this.passT = 0;
      this.lastCol = 0;
      if (this.row >= cl.rows) this.done = true;
    }
    return true;
  }
  /** jump to the finished cloth */
  finish() {
    if (this.done) return;
    drawCells(this.cx, this.cl, this.cs, this.P, this.row, this.cl.rows - 1, 0, this.cl.cols - 1);
    this.row = this.cl.rows;
    this.done = true;
  }
  get shuttleVisible() { return !this.done && this.wait <= 0; }
  get shuttleY() { return Math.min(this.Hc, (this.row + this.band) * this.cs) + 2; }
  get fromX() { return this.dir > 0 ? 0 : this.W; }
}
