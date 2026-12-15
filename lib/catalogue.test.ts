import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CHAPTERS, FORBIDDEN, ITEMS, MAT_SHADES, NAPKIN_SIZES, PATTA_SIZES, SHADES, TERRY_SIZES, imgSrc, mapSrc, shadeByName,
} from "./catalogue";
import { ORDER_HINTS, PRODUCTS } from "./site";

describe("catalogue data", () => {
  it("orders the six chapters", () =>
    expect(CHAPTERS.map((c) => c.id)).toEqual(["terry", "napkins", "bouquets", "bath", "jacquard", "patta"]));

  it("counts the range", () => expect(CHAPTERS.map((c) => c.items.length)).toEqual([11, 5, 4, 3, 5, 7]));

  it("has unique ids", () => expect(new Set(Object.keys(ITEMS)).size).toBe(35));

  it("pins terry sizes and GSM", () =>
    expect(TERRY_SIZES.map((s) => [s.code, s.gsm])).toEqual([
      ["1421", "50–130 GSM"], ["1938", "90–150 GSM"], ["2754", "250–350 GSM"], ["3060", "300–600 GSM"], ["3672", "450–750 GSM"],
    ]));

  it("pins napkin, Jacquard and Patta sizes", () => {
    expect(NAPKIN_SIZES.map((s) => s.inch)).toEqual(["12″ × 18″", "14″ × 21″", "19″ × 32″"]);
    expect(ITEMS.jacquard.sizes!.map((s) => s.code)).toEqual(["6090", "72100"]);
    expect(PATTA_SIZES.map((s) => s.code)).toEqual(["18″ × 120″", "36″ × 72″", "60″ × 90″", "8′ × 10′", "10′ × 10′", "15′ × 10′"]);
  });

  it("ships every image at 160, 480 and 960", () => {
    for (const it of Object.values(ITEMS))
      for (const w of [160, 480, 960] as const) expect(existsSync(`public${imgSrc(it.img, w)}`), `${it.img}-${w}`).toBe(true);
  });

  it("ships a yarn map and a large picture for every cloth, and leaves the bouquets as they are", () => {
    for (const it of Object.values(ITEMS)) {
      expect(!!it.yarn, it.id).toBe(it.kind !== "bouquets");
      if (!it.yarn) continue;
      expect(existsSync(`public${mapSrc(it.map!)}`), it.map).toBe(true);
      expect(existsSync(`public${imgSrc(it.img, 1500)}`), it.img).toBe(true);
    }
  });

  it("ships a dye map, one L per towel and two real colours for every dyeable item", () => {
    const dyeable = Object.values(ITEMS).filter((i) => i.shades);
    expect(dyeable).toHaveLength(22);
    for (const it of dyeable) {
      expect(existsSync(`public${mapSrc(it.map!)}`), it.map).toBe(true);
      expect(it.L!.length, it.id).toBe(it.kind === "terry" || it.kind === "napkins" ? 2 : 1);
      expect(it.real).toHaveLength(2);
      expect(it.shades!.length).toBeGreaterThan(0);
    }
  });

  it("uses only valid shade hexes", () => {
    for (const [, h] of [...SHADES, ...MAT_SHADES]) expect(h).toMatch(/^#[0-9A-F]{6}$/);
    expect(SHADES).toHaveLength(12);
    expect(MAT_SHADES.map(([n]) => n)).toEqual(["Beige", "White", "Brown", "Maroon", "Charcoal"]);
  });

  it("finds a shade by name, any case", () => {
    expect(shadeByName(ITEMS.peacock, "crimson")).toEqual(["Crimson", "#DD2D4B"]);
    expect(shadeByName(ITEMS.mat, "MAROON")?.[0]).toBe("Maroon");
    expect(shadeByName(ITEMS.robe, "crimson")).toBeUndefined();
    expect(shadeByName(ITEMS.peacock, null)).toBeUndefined();
  });

  it("keeps unconfirmed claims out", () => {
    const all = JSON.stringify(CHAPTERS);
    for (const re of FORBIDDEN) expect(all).not.toMatch(re);
  });

  it("maps every item to an enquiry product with a hint", () => {
    for (const it of Object.values(ITEMS)) expect(PRODUCTS).toContain(it.product);
    expect(ITEMS.cone.product).toBe("Napkin bouquets");
    for (const p of PRODUCTS) expect(ORDER_HINTS[p]).toBeTruthy();
  });
});
