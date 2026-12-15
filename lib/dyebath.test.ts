import { describe, expect, it } from "vitest";
import { MAT_SHADES, SHADES } from "./catalogue";
import { clothColour, dyeFor, hexRGB } from "./dyebath";

// pile with deep shadow and bright tips, harsher than on our towels
const pile = Array.from({ length: 900 }, (_, i) => 0.45 * (0.62 + 0.72 * ((i * 0.618) % 1)));
const asLight = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

describe("dye bath", () => {
  it("makes the whole cloth average to the swatch, up to the brightest a screen can show", () => {
    for (const [name, hex] of [...SHADES, ...MAT_SHADES]) {
      const want = hexRGB(hex), dye = dyeFor(pile, 0.45, want), got = clothColour(pile, 0.45, dye);
      got.forEach((v, i) => {
        if (dye[i] > 0.995) expect(v, `${name} ${i}`).toBeLessThanOrEqual(want[i] + 0.01); // dyed as bright as it goes
        else expect(Math.abs(asLight(v) - asLight(want[i])), `${name} ${i}`).toBeLessThan(0.01);
      });
    }
  });
  it("leaves the shade alone when there is nothing to measure", () => expect(dyeFor([], 0.5, [0.2, 0.4, 0.6])).toEqual([0.2, 0.4, 0.6]));
});
