import { describe, expect, it } from "vitest";
import { CHAPTERS } from "./catalogue";
import { buildChapters, EMPTY_OVERRIDES, type Overrides } from "./catalogue-overrides";

const terry = CHAPTERS.find((c) => c.id === "terry")!;
const first = terry.items[0];
const photo = { base: "/media/catalogue/0b5a3a2e-1111-4222-8333-444455556666/img", w: 960, h: 1200 };

describe("catalogue overrides", () => {
  it("changes nothing when there are no overrides", () => {
    expect(buildChapters(EMPTY_OVERRIDES)).toEqual(CHAPTERS.map((c) => ({ ...c, items: [...c.items] })));
    expect(buildChapters(null).length).toBe(CHAPTERS.length);
  });

  it("applies text and photo changes and turns the live re-dye off for a new photo", () => {
    const o: Overrides = { ...EMPTY_OVERRIDES, items: { [first.id]: { name: "Renamed", photo } } };
    const it = buildChapters(o).find((c) => c.id === "terry")!.items.find((i) => i.id === first.id)!;
    expect(it.name).toBe("Renamed");
    expect(it.img).toBe(photo.base);
    expect(it.map).toBeUndefined();
    expect(it.yarn).toBeUndefined();
    expect(it.shades).toEqual(first.shades);
  });

  it("hides, reorders and adds designs, but never empties a chapter", () => {
    const o: Overrides = {
      ...EMPTY_OVERRIDES,
      items: Object.fromEntries(terry.items.map((i) => [i.id, { hidden: true }])),
      added: [{ id: "new-one", kind: "napkins", name: "New", pile: "Cotton", desc: "A new napkin", photo, addedAt: "", order: 0 }],
    };
    const ch = buildChapters(o);
    expect(ch.find((c) => c.id === "terry")!.items.length).toBe(1);
    expect(ch.find((c) => c.id === "napkins")!.items[0].id).toBe("new-one");
    expect(buildChapters(o, { includeHidden: true }).find((c) => c.id === "terry")!.items.length).toBe(terry.items.length);
  });

  it("hides and reorders chaddar styles, but keeps the group picture first", () => {
    const o: Overrides = { ...EMPTY_OVERRIDES, items: { patta: { hidden: true, order: 500 }, "patta-sunset": { hidden: true }, "patta-navy": { order: 1 } } };
    const ids = buildChapters(o).find((c) => c.id === "patta")!.items.map((i) => i.id);
    expect(ids.slice(0, 2)).toEqual(["patta", "patta-navy"]);
    expect(ids).not.toContain("patta-sunset");
  });

  it("ignores added designs with a bad photo or in a fixed chapter", () => {
    const o: Overrides = {
      ...EMPTY_OVERRIDES,
      added: [
        { id: "bad", kind: "napkins", name: "x", pile: "x", desc: "x", photo: { base: "https://evil.example/x", w: 1, h: 1 }, addedAt: "" },
        { id: "fixed", kind: "patta", name: "x", pile: "x", desc: "x", photo, addedAt: "" },
      ],
    };
    const ids = buildChapters(o).flatMap((c) => c.items.map((i) => i.id));
    expect(ids).not.toContain("bad");
    expect(ids).not.toContain("fixed");
  });
});
