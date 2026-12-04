import { describe, expect, it } from "vitest";
import { deepLinkSearch, parseDeepLink } from "./deeplink";

describe("deep links", () => {
  it("parses a design and shade", () => expect(parseDeepLink("?d=peacock&s=Crimson")).toEqual({ id: "peacock", shade: "Crimson" }));
  it("canonicalises the shade name", () => expect(parseDeepLink("?d=mat&s=maroon")).toEqual({ id: "mat", shade: "Maroon" }));
  it("ignores an unknown design", () => expect(parseDeepLink("?d=nope")).toBeNull());
  it("ignores no design", () => expect(parseDeepLink("")).toBeNull());
  it("drops a shade the design doesn't have", () => {
    expect(parseDeepLink("?d=robe&s=crimson")).toEqual({ id: "robe", shade: null });
    expect(parseDeepLink("?d=mat&s=teal")).toEqual({ id: "mat", shade: null });
  });
  it("builds the search part", () => {
    expect(deepLinkSearch("peacock", "Crimson")).toBe("?d=peacock&s=crimson");
    expect(deepLinkSearch("peacock")).toBe("?d=peacock");
    expect(deepLinkSearch("peacock", null)).toBe("?d=peacock");
    expect(deepLinkSearch(null)).toBe("");
  });
});
