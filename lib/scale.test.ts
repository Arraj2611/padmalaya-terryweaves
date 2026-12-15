import { describe, expect, it } from "vitest";
import { layoutScale, type ScaleKind, type ScaleLayout } from "./scale";

const KINDS: ScaleKind[] = ["terry", "napkins", "patta"];
const centres = (l: ScaleLayout) => l.pieces.map((p) => p.x + p.w / 2);
// rough rendered width: 0.56 em per character for the name row, 12 px text for the second row
const need = (l: ScaleLayout, i: number) => {
  const a = l.pieces[i - 1], b = l.pieces[i];
  return Math.max((0.56 * l.fontSize * (a.label.length + b.label.length)) / 2, (0.56 * 12 * (a.sub.length + b.sub.length)) / 2) + 6;
};

describe("sizes to scale", () => {
  it("keeps pieces in order without overlap", () => {
    for (const kind of KINDS)
      for (const host of [320, 560, 1096, 1400]) {
        const l = layoutScale(kind, host);
        for (let i = 1; i < l.pieces.length; i++) expect(l.pieces[i].x).toBeGreaterThanOrEqual(l.pieces[i - 1].x + l.pieces[i - 1].w);
      }
  });

  it("draws terry to true relative scale", () => {
    const l = layoutScale("terry", 1096);
    expect(Math.abs(l.pieces[4].h / l.pieces[0].h / (183 / 53) - 1)).toBeLessThan(0.005);
    expect(Math.abs(l.pieces[4].h / l.person.h / (183 / 170) - 1)).toBeLessThan(0.005);
  });

  it("fills the host width for patta, never under 560", () => {
    expect(layoutScale("patta", 1096).width).toBe(1096);
    expect(layoutScale("patta", 320).width).toBe(560);
    const l = layoutScale("patta", 1096);
    expect(l.pieces[5].x + l.pieces[5].w).toBeLessThanOrEqual(1096);
  });

  it("sizes terry and napkins by height, and fits the row to a phone", () => {
    for (const kind of ["terry", "napkins"] as const) {
      expect(layoutScale(kind, 900).width).toBe(layoutScale(kind, 1400).width);
      for (const host of [300, 343, 375]) {
        const l = layoutScale(kind, host), c = centres(l), last = l.pieces[l.pieces.length - 1];
        expect(last.x + last.w, `${kind} ${host}`).toBeLessThanOrEqual(l.width);
        expect(l.width, `${kind} ${host}`).toBeLessThanOrEqual(host);
        for (let i = 1; i < c.length; i++) expect(c[i] - c[i - 1]).toBeGreaterThanOrEqual((0.56 * l.fontSize * (l.pieces[i - 1].label.length + l.pieces[i].label.length)) / 2);
        expect(l.person.h, `${kind} ${host}`).toBeGreaterThan(100);
      }
    }
  });

  it("leaves room for every label", () => {
    for (const kind of KINDS)
      for (const host of [560, 1096]) {
        const l = layoutScale(kind, host), c = centres(l);
        for (let i = 1; i < c.length; i++) expect(c[i] - c[i - 1], `${kind} ${host} #${i}`).toBeGreaterThanOrEqual(need(l, i) - 1e-6);
      }
  });

  it("keeps the person's label clear of the first label", () => {
    for (const kind of KINDS)
      for (const host of [560, 1096]) {
        const l = layoutScale(kind, host);
        expect(centres(l)[0] - (l.person.x + l.person.w / 2)).toBeGreaterThanOrEqual(60);
      }
  });

  it("labels each kind", () => {
    const t = layoutScale("terry", 1096), n = layoutScale("napkins", 1096), p = layoutScale("patta", 1096);
    expect(t.pieces.map((x) => [x.label, x.sub])).toEqual([["1421", "14″ × 21″"], ["1938", "19″ × 38″"], ["2754", "27″ × 54″"], ["3060", "30″ × 60″"], ["3672", "36″ × 72″"]]);
    expect(n.pieces.map((x) => x.label)).toEqual(["12″ × 18″", "14″ × 21″", "19″ × 32″"]);
    expect(n.pieces[0].sub).toBe("30 × 46");
    expect(p.pieces[0]).toMatchObject({ label: "18″ × 120″", sub: "46 × 305", aria: "18″ × 120″, 46 × 305 cm" });
    expect([t.fontSize, n.fontSize, p.fontSize]).toEqual([15, 15, 14]);
    expect([t.height, p.height]).toEqual([280, 300]);
  });
});
