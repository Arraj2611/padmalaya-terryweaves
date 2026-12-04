import { describe, expect, it } from "vitest";
import { SLIP_MAX, describeLine, enquiryProduct, parseSlip, slipText, waSlipLink, type SlipLine } from "./slip";

const L = (o: Partial<SlipLine>): SlipLine => ({ id: "peacock", shade: "", hex: "", sizes: [], qty: "", ...o });

describe("slip text", () => {
  it("describes a terry line", () =>
    expect(describeLine(L({ shade: "Crimson", hex: "#DD2D4B", sizes: ["2754", "3060"], qty: "500" }))).toBe(
      "Peacock terry towel, shade Crimson, sizes 2754, 3060, quantity 500",
    ));

  it("describes a napkin and a bouquet", () => {
    expect(describeLine(L({ id: "plain", sizes: ["12″ × 18″"] }))).toBe("Plain napkin, size 12″ × 18″");
    expect(describeLine(L({ id: "cone" }))).toBe("Rose Cone");
  });

  it("writes the WhatsApp text", () =>
    expect(slipText([L({ qty: "500" }), L({ id: "mat", shade: "Maroon" })])).toBe(
      "Hello Padmalaya Terryweaves, I'd like a quote for these, from your online catalogue:\n\n1. Peacock terry towel, quantity 500\n2. Bath Mats, shade Maroon\n\nThank you.",
    ));

  it("links the text to WhatsApp", () =>
    expect(waSlipLink([L({})])).toBe(`https://wa.me/919370588999?text=${encodeURIComponent(slipText([L({})]))}`));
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
