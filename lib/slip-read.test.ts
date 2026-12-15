import { describe, expect, it } from "vitest";
import { ITEMS, fullName } from "./catalogue";
import { describeLine, slipText, type SlipLine } from "./slip";
import { readSlip } from "./slip-read";

const line = (id: string, over: Partial<SlipLine> = {}): SlipLine => ({ id, shade: "", hex: "", sizes: [], qty: "", ...over });

describe("a written slip read back", () => {
  it("finds every design in every shade, with its colours, sizes and quantity", () => {
    for (const it of Object.values(ITEMS)) {
      for (const [shade, hex] of it.shades?.length ? it.shades : ([["", ""]] as const)) {
        const r = readSlip(`WhatsApp slip PT-7K3QX:\n1. ${describeLine(line(it.id, { shade, hex, sizes: ["30 × 60 in", "S"], qty: "500" }))}`)!;
        const [row] = r.rows;
        expect([it.id, r.before, r.after, row.name, row.sizes, row.qty]).toEqual([it.id, "WhatsApp slip PT-7K3QX:", "", fullName(it), "30 × 60 in, S", "500"]);
        expect(row.href.split("/")[2]).toBe(it.id);
        if (shade) expect(row.colour).toEqual([[shade, hex.toUpperCase()]]);
      }
      const asShown = readSlip(`1. ${describeLine(line(it.id, { qty: "5" }))}`)!.rows[0];
      expect(asShown.colour.length).toBe(it.shades && it.real ? (it.realName ? 1 : 2) : it.yarns ? 1 : 0);
    }
  });
  it("reads the message of an emailed slip, words around it kept", () => {
    const ids = Object.keys(ITEMS).slice(0, 12), r = readSlip(`Order enquiry: ${slipText(ids.map((id) => line(id, { qty: "10" })))}`)!;
    expect(r.rows.length).toBe(12);
    expect(r.before).toContain("Order enquiry: Hello");
    expect(r.after).toBe("Thank you.");
  });
  it("shows only the main colour of slips saved when every stripe was listed", () => {
    const r = readSlip("WhatsApp slip PT-WQXM5:\n1. Patta Chaddar (Border Band), shade Maroon #7F1831 with Mustard #D4981F, Navy #1B2F6B, size 36″ × 72″, quantity 200\n2. Patta Chaddar (Navy Stripe), colours Navy #1B2F6B, Maroon #7F1831, Mustard #D4981F, quantity 5")!;
    expect(r.rows.map((x) => [x.colour, x.sizes, x.qty])).toEqual([[[["Maroon", "#7F1831"]], "36″ × 72″", "200"], [[["Navy", "#1B2F6B"]], "", "5"]]);
  });
  it("leaves ordinary notes alone, and shows a design it doesn't know without a picture", () => {
    for (const t of ["Sent catalogue", "1. call back\n2. send samples", "1. Peacock, size S\nand then\n2. Lotus, size S"]) expect(readSlip(t)).toBeNull();
    const [row] = readSlip("1. Old Design, shade Red #AA0000, quantity 20")!.rows;
    expect([row.name, row.img, row.colour, row.qty]).toEqual(["Old Design", "", [["Red", "#AA0000"]], "20"]);
  });
});
