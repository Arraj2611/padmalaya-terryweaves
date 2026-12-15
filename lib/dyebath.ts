// What to dye the yarn so the finished cloth, with all its highlights and shadows, averages to the shade asked for.
// Loops catch light and throw shadow, so dyeing every thread the exact hex gives a cloth that looks a little off it.
export type RGB = readonly [number, number, number]; // 0..1, as on screen

export const hexRGB = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const lightness = (c: RGB) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

/** One channel of a dyed, coloured thread: the same sum as `dyed` in yarn.ts, for cloth with no white in it. */
const channel = (r: number, b: number) => (r < 1 ? b * Math.max(r, 0) ** (1 + 0.28 * (1 - b)) : b + (1 - b) * Math.min(0.6, (r - 1) * 0.42));

/** The average colour of cloth whose threads have these lightnesses (against `ref`) once dyed `b`. */
export const clothColour = (light: ArrayLike<number>, ref: number, b: RGB): RGB =>
  b.map((v) => {
    let s = 0;
    for (let i = 0; i < light.length; i++) s += lin(channel(light[i] / ref, v));
    return gam(s / Math.max(1, light.length));
  }) as unknown as RGB;

/** The dye that makes that cloth average to `want`. */
export function dyeFor(light: ArrayLike<number>, ref: number, want: RGB): RGB {
  if (!light.length) return want;
  let b = [...want];
  for (let n = 0; n < 10; n++) {
    const got = clothColour(light, ref, b as unknown as RGB);
    b = b.map((v, i) => gam(Math.min(1, Math.max(0, (lin(v) * (lin(want[i]) + 1e-4)) / (lin(got[i]) + 1e-4)))));
  }
  return b as unknown as RGB;
}
