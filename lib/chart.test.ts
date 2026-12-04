import { describe, expect, it } from "vitest";
import { chartColour, chartPalette, isShadow, type RGB } from "./chart";

// The Jacquard render's own colours
const BLUE: RGB = [34, 49, 105], CREAM: RGB = [200, 185, 166], GREEN: RGB = [47, 63, 48], MAROON: RGB = [94, 41, 45];
const SHADOW: RGB = [18, 17, 24];

const mix = (a: RGB, b: RGB, t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
const near = (a: RGB, b: RGB, tol = 12) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
function pixels(parts: [RGB, number, number?][]): Uint8ClampedArray {
  const out: number[] = [];
  for (const [c, n, alpha = 255] of parts) for (let i = 0; i < n; i++) out.push(c[0], c[1], c[2], alpha);
  return new Uint8ClampedArray(out);
}

describe("chartPalette", () => {
  it("finds the flat colours of the cloth and leaves out the blends at the edges of motifs", () => {
    const blend = mix(BLUE, CREAM, 0.5);
    const pal = chartPalette(pixels([[BLUE, 600], [CREAM, 300], [blend, 250], [GREEN, 200], [MAROON, 150]]));
    for (const c of [BLUE, CREAM, GREEN, MAROON]) expect(pal.some((p) => near(p, c))).toBe(true);
    expect(pal.some((p) => near(p, blend, 30))).toBe(false);
  });

  it("ignores transparent pixels around the cloth", () => {
    const pal = chartPalette(pixels([[BLUE, 300], [CREAM, 200], [[250, 20, 200], 900, 0]]));
    expect(pal.some((p) => near(p, [250, 20, 200], 60))).toBe(false);
  });
});

describe("chartColour", () => {
  const pal = [BLUE, CREAM, GREEN, MAROON];

  it("gives a square that is mostly ground the ground colour", () => {
    expect(chartColour(mix(GREEN, CREAM, 0.3), pal)).toEqual(GREEN);
    expect(chartColour(mix(MAROON, CREAM, 0.3), pal)).toEqual(MAROON);
  });

  it("gives a square that is mostly motif the cream", () => {
    expect(chartColour(mix(GREEN, CREAM, 0.7), pal)).toEqual(CREAM);
    expect(chartColour(mix(BLUE, CREAM, 0.7), pal)).toEqual(CREAM);
  });

  it("never colours a green-and-cream square maroon", () => {
    for (const t of [0.35, 0.45, 0.5, 0.55, 0.65]) expect([GREEN, CREAM]).toContainEqual(chartColour(mix(GREEN, CREAM, t), pal));
  });
});

describe("isShadow", () => {
  it("marks the near-black of folds and gaps, not the grounds", () => {
    expect(isShadow(SHADOW)).toBe(true);
    for (const c of [BLUE, CREAM, GREEN, MAROON]) expect(isShadow(c)).toBe(false);
  });
});
