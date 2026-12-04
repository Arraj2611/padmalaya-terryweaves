// Colours for the Jacquard design chart (the catalogue's Jacquard unveiling). On point paper every square is painted
// one flat colour, ground or figure, so the chart uses only the cloth's flat colours: no in-between shades.
export type RGB = [number, number, number];

const APART = 72; // two chart colours look at least this different (see `seen`)
const NEAR = 24; // a pixel this close to a chart colour (RGB distance) counts towards it

const dist = (a: RGB, b: RGB) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** Squared difference as the eye sees it ("redmean" weighting): maroon and green, both dark, still count as far apart,
 *  while a lit and a shaded patch of the same blue count as close. */
function seen(a: RGB, b: RGB) {
  const rm = (a[0] + b[0]) / 2;
  return (2 + rm / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (2 + (255 - rm) / 256) * (a[2] - b[2]) ** 2;
}

/** Where c falls on the way from a to b (0 at a, 1 at b), the squared length of that way, and how far (squared) c lies
 *  from the nearest point on it. */
function along(c: RGB, a: RGB, b: RGB) {
  const ab: RGB = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const t = ((c[0] - a[0]) * ab[0] + (c[1] - a[1]) * ab[1] + (c[2] - a[2]) * ab[2]) / len2;
  const u = Math.min(1, Math.max(0, t));
  return { t, len2, off: dist(c, [a[0] + u * ab[0], a[1] + u * ab[1], a[2] + u * ab[2]]) };
}

/** True when c is only a mix of a and b, as where a cream motif meets the ground. */
function isBlend(c: RGB, a: RGB, b: RGB) {
  const { t, len2, off } = along(c, a, b);
  return t > 0.15 && t < 0.85 && off < 0.04 * len2;
}

/** The cloth's flat colours (grounds, motif cream, border) from RGBA pixels: the commonest colours, skipping any that
 *  is only a blend of two already found. Transparent pixels are ignored. */
export function chartPalette(rgba: ArrayLike<number>, k = 5): RGB[] {
  const count = new Uint32Array(32768);
  for (let i = 0; i < rgba.length; i += 4)
    if (rgba[i + 3] > 200) count[((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3)]++;
  const bins: number[] = [];
  for (let b = 0; b < count.length; b++) if (count[b]) bins.push(b);
  bins.sort((a, b) => count[b] - count[a]);

  const pal: RGB[] = [];
  for (const b of bins.slice(0, 400)) {
    const c: RGB = [(b >> 10) * 8 + 4, ((b >> 5) & 31) * 8 + 4, (b & 31) * 8 + 4];
    if (pal.some((p) => seen(c, p) <= APART * APART)) continue;
    if (pal.some((a, i) => pal.some((q, j) => j > i && isBlend(c, a, q)))) continue;
    if (pal.push(c) === k) break;
  }
  if (!pal.length) return [[128, 128, 128]];

  // settle each colour on the mean of the pixels close to it
  const sum = pal.map(() => [0, 0, 0, 0]), r2 = NEAR * NEAR;
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] <= 200) continue;
    const p: RGB = [rgba[i], rgba[i + 1], rgba[i + 2]];
    pal.forEach((q, j) => {
      if (dist(p, q) < r2) { sum[j][0] += p[0]; sum[j][1] += p[1]; sum[j][2] += p[2]; sum[j][3]++; }
    });
  }
  return pal.map((q, j) => (sum[j][3] ? [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]] : q));
}

/** The one colour a chart square takes. A square's average colour is a mix of two cloth colours, and the square takes
 *  whichever makes up more of it, as a designer marks a square figure or ground. */
export function chartColour(p: RGB, pal: readonly RGB[]): RGB {
  let best = pal[0], bestOff = dist(p, pal[0]);
  for (let i = 0; i < pal.length; i++)
    for (let j = i + 1; j < pal.length; j++) {
      const { t, off } = along(p, pal[i], pal[j]);
      if (off < bestOff) {
        bestOff = off;
        best = t < 0.5 ? pal[i] : pal[j];
      }
    }
  return best;
}

/** The near-black of folds and gaps: not part of the design, so those squares stay empty. */
export const isShadow = (c: RGB) => Math.max(c[0], c[1], c[2]) < 48;
