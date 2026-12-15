import { describe, expect, it } from "vitest";
import { inflateRawSync } from "node:zlib";
import { xlsx } from "./xlsx";

/** Reads the stored files back out of the zip, following the central directory. */
function unzip(b: Buffer): Record<string, string> {
  const end = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  let p = b.readUInt32LE(end + 16);
  const out: Record<string, string> = {};
  for (let i = 0; i < b.readUInt16LE(end + 10); i++) {
    const size = b.readUInt32LE(p + 20), nameLen = b.readUInt16LE(p + 28), local = b.readUInt32LE(p + 42);
    const name = b.subarray(p + 46, p + 46 + nameLen).toString();
    const start = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
    out[name] = inflateRawSync(b.subarray(start, start + size)).toString();
    p += 46 + nameLen;
  }
  return out;
}

describe("xlsx writer", () => {
  it("writes a workbook whose sheets hold the rows as text, never formulas", () => {
    const files = unzip(xlsx([{ name: "Leads/Dec", rows: [["Company", "Pieces"], ["=SUM(A1) & <b>", 3000]] }]));
    expect(Object.keys(files)).toContain("xl/worksheets/sheet1.xml");
    expect(files["xl/workbook.xml"]).toContain('name="Leads Dec"');
    const sheet = files["xl/worksheets/sheet1.xml"];
    expect(sheet).toContain("=SUM(A1) &amp; &lt;b&gt;");
    expect(sheet).not.toContain("<f>");
    expect(sheet).toContain("<v>3000</v>");
    expect(sheet).toContain('<autoFilter ref="A1:B2"/>');
  });
});
