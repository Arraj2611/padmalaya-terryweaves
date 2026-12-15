import { describe, expect, it } from "vitest";
import { dueState, hotFirst, hotValue, isHot, isoDate, newLead, parseCsv, phone, rowsToInputs, sameLead, toCsv, waTo } from "./leads-model";

describe("lead helpers", () => {
  it("reads dates the way the sheet writes them", () => {
    expect(isoDate("2026-12-4")).toBe("2026-12-04");
    expect(isoDate("14/12/2026")).toBe("2026-12-14");
    expect(isoDate("46005")).toBe("2025-12-14");
    expect(isoDate("next week")).toBe("");
  });

  it("puts Indian mobiles in one shape", () => {
    expect(phone("98400 12345")).toBe("+919840012345");
    expect(phone("+91-98400-12345")).toBe("+919840012345");
    expect(phone("098400 12345")).toBe("+919840012345");
  });

  it("works out what is due", () => {
    const today = "2026-12-14";
    expect(dueState({ nextFollowUp: "2026-12-13", stage: "Contacted" }, today)).toBe("overdue");
    expect(dueState({ nextFollowUp: "2026-12-14", stage: "New lead" }, today)).toBe("today");
    expect(dueState({ nextFollowUp: "2026-12-16", stage: "New lead" }, today)).toBe("soon");
    expect(dueState({ nextFollowUp: "2026-12-30", stage: "New lead" }, today)).toBe("later");
    expect(dueState({ nextFollowUp: "2026-12-01", stage: "Won" }, today)).toBe("none");
  });

  it("builds WhatsApp links only for real numbers", () => {
    expect(waTo("+919840012345", "Hi there")).toBe("https://wa.me/919840012345?text=Hi%20there");
    expect(waTo("12345")).toBeNull();
  });
});

describe("CSV", () => {
  it("parses quoted cells, line breaks and a BOM", () => {
    const rows = parseCsv('﻿Company,Fair notes\r\n"Acme, Chennai","Wants 400 GSM\nsamples ""soon"""\r\n');
    expect(rows).toEqual([["Company", "Fair notes"], ["Acme, Chennai", 'Wants 400 GSM\nsamples "soon"']]);
  });

  it("maps the fair tracker's headings and reports unknown ones", () => {
    const { inputs, unknown } = rowsToInputs([
      ["Company", "Mobile (+91)", "WhatsApp OK?", "Next follow-up date", "Fair notes", "Mystery"],
      ["Acme Uniforms", "98400 12345", "Yes", "15/12/2026", "Met at stall", "x"],
      ["", "", "", "", "", ""],
    ]);
    expect(unknown).toEqual(["Mystery"]);
    expect(inputs).toEqual([{ company: "Acme Uniforms", mobile: "98400 12345", whatsappOk: "Yes", nextFollowUp: "15/12/2026", notes: "Met at stall" }]);
    const l = newLead(inputs[0]);
    expect([l.mobile, l.nextFollowUp, l.stage]).toEqual(["+919840012345", "2026-12-15", "New lead"]);
  });

  it("spots the same lead by mobile or email", () => {
    const a = { company: "Acme Uniforms", mobile: "+919840012345", email: "buy@acme.in" };
    expect(sameLead(a, { company: "ACME uniforms", mobile: "9840012345" })).toBe(true);
    expect(sameLead(a, { company: "Other Co", mobile: "9840012345" })).toBe(false);
    expect(sameLead(a, { email: "BUY@acme.in" })).toBe(true);
    expect(sameLead(a, { company: "Acme Uniforms" })).toBe(false);
  });

  it("exports safely and round-trips through the importer", () => {
    const l = newLead({ company: "=HYPERLINK(1)", contact: "Ravi", notes: 'Line one\nsaid "yes"' }, new Date("2026-12-14T00:00:00Z"));
    const csv = toCsv([l]);
    expect(csv).toContain("'=HYPERLINK(1)");
    const { inputs } = rowsToInputs(parseCsv(csv));
    expect(inputs[0].contact).toBe("Ravi");
    expect(inputs[0].notes).toBe('Line one\nsaid "yes"');
  });
});

describe("hot leads", () => {
  it("reads a tick, yes or hot as Yes and anything else as blank", () => {
    expect(hotValue("Yes")).toBe("Yes");
    expect(hotValue("✓")).toBe("Yes");
    expect(hotValue("hot")).toBe("Yes");
    expect(hotValue("")).toBe("");
    expect(hotValue("maybe")).toBe("");
  });
  it("imports the Hot column and sorts hot leads first", () => {
    const { inputs } = rowsToInputs([["Company", "Mobile", "Hot"], ["Cold Co", "9840000001", ""], ["Warm Co", "9840000002", "Yes"]]);
    const leads = inputs.map((i) => newLead(i));
    expect(leads.map((l) => l.hot)).toEqual(["", "Yes"]);
    expect([...leads].sort(hotFirst).map((l) => l.company)).toEqual(["Warm Co", "Cold Co"]);
    expect(isHot({ hot: undefined })).toBe(false);
  });
});
