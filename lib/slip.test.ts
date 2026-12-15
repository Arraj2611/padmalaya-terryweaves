import { describe, expect, it } from "vitest";
import { SLIP_MAX, describeLine, enquiryProduct, parseSlip, slipText, waSlipLink, waText, type SlipLine } from "./slip";
import { existsSync } from "node:fs";
import { ITEMS, fullName } from "./catalogue";
import { cardPath } from "./deeplink";

const L = (o: Partial<SlipLine>): SlipLine => ({ id: "peacock", shade: "", hex: "", sizes: [], qty: "", ...o });

describe("slip text", () => {
  it("describes a terry line", () =>
    expect(describeLine(L({ shade: "Crimson", hex: "#DD2D4B", sizes: ["2754", "3060"], qty: "500" }))).toBe(
      "Terry Towel (Peacock), shade Crimson #DD2D4B, sizes 2754, 3060, quantity 500",
    ));

  it("describes a napkin and a bouquet", () => {
    expect(describeLine(L({ id: "plain", sizes: ["12″ × 18″"] }))).toMatch(/^Napkin \(Plain\), colours as shown #[0-9A-F]{6} and #[0-9A-F]{6}, size 12″ × 18″$/);
    expect(describeLine(L({ id: "cone" }))).toBe("Napkin Bouquet (Rose Cone)");
  });

  it("writes the WhatsApp text", () =>
    expect(slipText([L({ shade: "Crimson", qty: "500" }), L({ id: "mat", shade: "Maroon" })])).toBe(
      "Hello Padmalaya Terryweaves, I'd like a quote for these, from your online catalogue:\n\n1. Terry Towel (Peacock), shade Crimson #DD2D4B, quantity 500\n2. Bath Mats, shade Maroon #7C1F35\n\nThank you.",
    ));

  it("sends a hex for every colour the buyer can pick, and for every cloth as shown", () => {
    for (const it of Object.values(ITEMS)) {
      for (const [name, hex] of it.shades ?? []) expect(describeLine(L({ id: it.id, shade: name, hex })), it.id).toContain(`shade ${name} ${hex}`);
      if (it.shades) expect(describeLine(L({ id: it.id, shade: it.realName ?? "As shown" })), it.id).toContain(it.real![0]);
      for (const [name, hex] of it.yarns ?? []) expect(describeLine(L({ id: it.id })), it.id).toContain(`${name} ${hex}`);
    }
    expect(describeLine(L({ id: "patta-border", shade: "Navy", hex: "#1B2F6B" }))).toBe(
      "Patta Chaddar (Border Band), shade Navy #1B2F6B with Mustard #D4981F, Navy #1B2F6B, Brick Red #9C201C, Bottle Green #0C3B2A",
    );
  });

  it("fits the longest slip inside what the form and the CRM accept", () =>
    expect(slipText(Array(SLIP_MAX).fill(L({ id: "patta-rainbow", sizes: ["18″ × 120″", "36″ × 72″", "60″ × 90″"], qty: "100000" }))).length).toBeLessThan(11500));

  it("lays out one design for WhatsApp, with a link to it in its shade", () =>
    expect(waText([L({ id: "patta-border", shade: "Maroon", sizes: ["36″ × 72″"] })])).toBe(
      "Hello Padmalaya Terryweaves, please send me a quote for this design:\n\n*Patta Chaddar (Border Band)*\nColour: Maroon #7F1831\n" +
      "Stripes: Mustard #D4981F, Navy #1B2F6B, Brick Red #9C201C, Bottle Green #0C3B2A\nSize: 36″ × 72″\nhttps://www.padmalayaterryweaves.com/d/patta-border",
    ));

  it("names the product first, then the design", () => {
    const n = (id: string) => fullName(ITEMS[id]);
    expect(["patta-border", "jacquard-diamond", "peacock", "plain", "cone", "robe-waffle", "robe", "mat", "patta"].map(n)).toEqual([
      "Patta Chaddar (Border Band)", "Jacquard Chaddar (Diamond)", "Terry Towel (Peacock)", "Napkin (Plain)", "Napkin Bouquet (Rose Cone)",
      "Bath Robe (Waffle)", "Bath Robe (Terry)", "Bath Mats", "Patta Chaddars",
    ]);
  });

  it("numbers a slip, and keeps every colour's hex", () => {
    const t = waText([L({ shade: "Crimson", qty: "500" }), L({ id: "mat", shade: "Maroon" })]);
    expect(t).toContain("these 2 designs:\n\n1. *Terry Towel (Peacock)*\nColour: Crimson #DD2D4B\nQuantity: 500\nhttps://");
    expect(t).toContain("\n\n2. *Bath Mats*\nColour: Maroon #7C1F35\n");
    for (const it of Object.values(ITEMS)) for (const [name, hex] of it.shades ?? []) expect(waText([L({ id: it.id, shade: name, hex })])).toContain(`Colour: ${name} ${hex}`);
    expect(waText(Array(9).fill(L({})))).not.toContain("https://");
  });

  it("has a picture card for every design in every shade", () => {
    for (const it of Object.values(ITEMS)) for (const s of [null, ...(it.shades ?? []).map(([n]) => n)]) expect(existsSync(`public${cardPath(it.id, s)}`), cardPath(it.id, s)).toBe(true);
  });

  it("links the text to WhatsApp", () =>
    expect(waSlipLink([L({})])).toBe(`https://wa.me/919185045653?text=${encodeURIComponent(waText([L({})]))}`));
});

describe("saved slip", () => {
  it("survives bad storage", () => {
    expect(parseSlip(null)).toEqual([]);
    expect(parseSlip("{")).toEqual([]);
    expect(parseSlip('{"a":1}')).toEqual([]);
  });

  it("keeps only valid lines", () => {
    const raw = JSON.stringify([
      { id: "nope" },
      { id: "peacock", hex: "red", sizes: ["2754", 7], qty: 5 },
      ...Array(40).fill({ id: "plain" }),
    ]);
    const out = parseSlip(raw);
    expect(out[0]).toEqual({ id: "peacock", shade: "", hex: "", sizes: ["2754"], qty: "" });
    expect(out).toHaveLength(SLIP_MAX);
  });

  it("keeps a valid hex and shade", () =>
    expect(parseSlip(JSON.stringify([{ id: "mat", shade: "Maroon", hex: "#7C1F35", sizes: [], qty: "40" }]))).toEqual([
      { id: "mat", shade: "Maroon", hex: "#7C1F35", sizes: [], qty: "40" },
    ]));
});

describe("enquiry product", () => {
  it("names one product when every line shares it", () =>
    expect(enquiryProduct([L({}), L({ id: "monogram" })])).toBe("Terry towels"));
  it("says more than one otherwise", () => expect(enquiryProduct([L({}), L({ id: "cone" })])).toBe("More than one"));
  it("says more than one for an empty slip", () => expect(enquiryProduct([])).toBe("More than one"));
});
