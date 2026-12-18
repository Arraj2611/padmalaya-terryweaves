import { afterEach, describe, expect, it, vi } from "vitest";
import { UNCONFIRMED_MAX, addSlip, attachSlip, cantReach, confirmSlip, dueState, hotFirst, hotValue, isHot, isSupplier, isUnconfirmed, isoDate, logMany, logOn, newLead, parseCsv, phone, rowsToInputs, sameLead, slipNeverCame, slipRef, toCsv, undoMany, waTo, type Lead } from "./leads-model";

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

  it("matches a second card whose company is spelt a little differently", () => {
    const a = { company: "Bhilosa Industries", mobile: "+919952800103", email: "duraim@bhilosa.com" };
    expect(sameLead(a, { company: "Bhilosa", mobile: "+919952800103" })).toBe(true);
    expect(sameLead({ ...a, company: "Sassle" }, { company: "Sassle (A Custom Print House)", mobile: "9952800103" })).toBe(true);
    expect(sameLead({ ...a, company: "Uni-Fab (S.Kumars fabrics)" }, { company: "Uni-Fab (S.Kumars dealer)", mobile: "9952800103" })).toBe(true);
    expect(sameLead({ ...a, company: "Jayasree Silks" }, { company: "Panchajanya Distributors / Jayasree Silks", mobile: "9952800103" })).toBe(true);
    // a different name on the same mobile is still caught by the email
    expect(sameLead({ ...a, company: "Vibha Designs" }, { company: "Vibha The Boutique", mobile: "9952800103", email: " DURAIM@bhilosa.com" })).toBe(true);
    // one owner, two different shops, no shared email: two leads
    expect(sameLead({ company: "Rekha Textiles", mobile: "9360005857", email: "" }, { company: "Lavanya Matching Centre", mobile: "9360005857" })).toBe(false);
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

describe("log for many", () => {
  const make = () => [
    newLead({ company: "A", mobile: "9840000001", email: "a@a.in", nextFollowUp: "2026-12-14" }),
    newLead({ company: "B", mobile: "", email: "b@b.in" }),
    newLead({ company: "C", mobile: "9840000003", whatsappOk: "No" }),
    newLead({ company: "D", mobile: "9840000004", stage: "Quotation sent" }),
    newLead({ company: "E", mobile: "9840000005" }),
  ];
  const msg = { channel: "WhatsApp", text: "Thank-you broadcast", next: "2026-12-18" };
  const ids = (l: ReturnType<typeof make>) => l.slice(0, 4).map((x) => x.id);

  it("logs the ticked leads it could reach, and only those", () => {
    const l = make();
    expect(logMany(l, ids(l), msg, "me@x.in", "b1")).toEqual({ logged: 2, unreachable: 2, already: 0 });
    expect(l.map((x) => x.stage)).toEqual(["Contacted", "New lead", "New lead", "Quotation sent", "New lead"]);
    expect(l.map((x) => x.nextFollowUp)).toEqual(["2026-12-18", "", "", "2026-12-18", ""]);
    expect([l[0].lastContactBy, l[0].activity[0].text, l[4].activity.length]).toEqual(["WhatsApp", "Thank-you broadcast", 0]);
  });

  it("doesn't log the same message twice on one day", () => {
    const l = make();
    logMany(l, ids(l), msg, "me", "b1");
    expect(logMany(l, ids(l), msg, "me", "b2")).toEqual({ logged: 0, unreachable: 2, already: 2 });
  });

  it("counts a mail round, and undoes everything", () => {
    const l = make(), before = structuredClone(l);
    logMany(l, ids(l), { ...msg, channel: "Email" }, "me", "b1");
    expect([l[0].mailRound, l[1].mailRound, l[3].mailRound]).toEqual(["1", "1", "0"]);
    expect(undoMany(l, "b1")).toBe(2);
    const strip = (x: typeof l) => x.map((y) => ({ ...y, updatedAt: "" }));
    expect(strip(l)).toEqual(strip(before));
    expect(undoMany(l, "nope")).toBe(0);
  });

  it("keeps later work when undoing", () => {
    const l = make();
    logMany(l, ids(l), msg, "me", "b1");
    logOn(l[0], { channel: "WhatsApp", text: "Wants 400 GSM", stage: "Requirement captured", next: "2026-12-20" }, "me");
    undoMany(l, "b1");
    expect([l[0].stage, l[0].nextFollowUp]).toEqual(["Requirement captured", "2026-12-20"]);
    expect(l[0].activity.map((a) => a.text)).toEqual(["Wants 400 GSM", "Stage: Contacted → Requirement captured"]);
    expect(l[3].nextFollowUp).toBe("");
  });

  it("knows who can't be reached, and who is a supplier", () => {
    expect(cantReach({ mobile: "", email: "", whatsappOk: "Ask" }, "WhatsApp")).toBe("No number");
    expect(cantReach({ mobile: "", email: "", whatsappOk: "Ask" }, "Email")).toBe("No email");
    expect(isSupplier({ segment: "Other", notes: "POSSIBLE YARN SUPPLIER, not a buyer. Visitor badge." })).toBe(true);
    expect(isSupplier({ segment: "Retail brand", notes: "Card lists a supplier email." })).toBe(false);
  });
});

describe("WhatsApp slips", () => {
  const slip = (o = {}) => ({ ref: "PT-7K3QX", text: "1. Terry Towel (Peacock)", name: "", phone: "", products: "Terry towels", ...o });
  const fair = () => newLead({ company: "Hotel Example", contact: "Anita", mobile: "9840000001", stage: "Contacted" });

  it("waits as not confirmed, and the same tap twice is one entry", () => {
    const l: ReturnType<typeof fair>[] = [];
    expect([addSlip(l, slip()), addSlip(l, slip())]).toEqual(["new", "same"]);
    expect([l.length, l[0].company, l[0].tags, isUnconfirmed(l[0]), l[0].activity.length]).toEqual([1, "WhatsApp slip PT-7K3QX", "PT-7K3QX", true, 1]);
    expect(addSlip(l, slip({ text: "1. Napkin (Plain)", name: "Ravi", phone: "98400 00002" }))).toBe("noted");
    expect([l.length, l[0].company, l[0].mobile, l[0].activity.length]).toEqual([1, "Ravi", "+919840000002", 2]);
  });

  it("goes on the lead we already have when the number matches, and changes nothing else there", () => {
    const l = [fair()];
    expect(addSlip(l, slip({ name: "Someone", phone: "09840000001" }))).toBe("noted");
    expect([l.length, l[0].contact, l[0].stage, l[0].flag, l[0].activity.length]).toEqual([1, "Anita", "Contacted", "", 1]);
  });

  it("ignores a number that isn't one", () => {
    const l: ReturnType<typeof fair>[] = [];
    addSlip(l, slip({ phone: "call me" }));
    expect(l[0].mobile).toBe("");
  });

  it("confirms a new buyer", () => {
    const l: ReturnType<typeof fair>[] = [];
    addSlip(l, slip());
    expect(confirmSlip(l, l[0].id, { name: "Ravi", phone: "9840000002" }, "me")).toBe(l[0].id);
    expect([l[0].company, l[0].mobile, l[0].flag, l[0].stage]).toEqual(["Ravi", "+919840000002", "", "Requirement captured"]);
  });

  it("joins a confirmed slip to the lead that has that number", () => {
    const l = [fair()];
    addSlip(l, slip());
    expect(confirmSlip(l, l[1].id, { name: "", phone: "9840000001" }, "me")).toBe(l[0].id);
    expect([l.length, l[0].company, l[0].stage]).toEqual([1, "Hotel Example", "Requirement captured"]);
    expect(l[0].activity.some((a) => a.text.includes("PT-7K3QX"))).toBe(true);
    expect(addSlip(l, slip({ text: "1. Bath Mats" }))).toBe("noted"); // the same buyer later
    expect(l).toHaveLength(1);
  });

  it("finds the slip number however it's typed, or in a pasted message", () => {
    for (const v of ["PT-7K3QX", "pt-7k3qx", " pt 7k3qx ", "PT7K3QX", "7k3qx", "Hello Padmalaya, please send me a quote\n\nSlip no. PT-7K3QX"]) expect(slipRef(v), v).toBe("PT-7K3QX");
    for (const v of ["", "hello", "PT-7K3", "PT-7K3Q0"]) expect(slipRef(v), v).toBe("");
  });

  it("attaches a slip from the lead's page", () => {
    const l = [fair(), newLead({ company: "Other" })];
    addSlip(l, slip());
    expect(attachSlip(l, l[0].id, "pt 7k3qx", "me")).toEqual({ result: "attached" });
    expect([l.length, l[0].company, l[0].mobile, l[0].stage, l[0].products]).toEqual([2, "Hotel Example", "+919840000001", "Requirement captured", "Terry towels"]);
    expect(attachSlip(l, l[0].id, "PT-7K3QX", "me")).toEqual({ result: "already" });
    expect(attachSlip(l, l[1].id, "PT-7K3QX", "me")).toEqual({ result: "elsewhere", other: "Hotel Example" });
    expect(attachSlip(l, l[1].id, "PT-22222", "me")).toEqual({ result: "missing" });
    expect(attachSlip(l, l[1].id, "hi", "me")).toEqual({ result: "nocode" });
    expect(attachSlip(l, "nope", "PT-7K3QX", "me")).toBeNull();
  });

  describe("several slips from one customer", () => {
    afterEach(() => void vi.useRealTimers());
    const day = (d: string) => vi.useFakeTimers().setSystemTime(new Date(`${d}T10:00:00+05:30`));
    const slips = (l: Lead) => l.activity.filter((a) => a.text.startsWith("WhatsApp slip")).length;

    it("keeps every list on the same lead: same phone, another phone, and a repeat order", () => {
      day("2026-12-16");
      const l = [fair()];
      addSlip(l, slip());
      attachSlip(l, l[0].id, "PT-7K3QX", "me");
      addSlip(l, slip({ text: "1. Bath Mats" })); // same phone, new list: joins by itself
      addSlip(l, slip({ ref: "PT-ABCDE", text: "1. Napkin (Plain)" })); // another phone: waits
      expect(l).toHaveLength(2);
      attachSlip(l, l[0].id, "PT-ABCDE", "me");
      addSlip(l, slip({ ref: "PT-ABCDE", text: "1. Bath Robe (Waffle)" })); // that phone is known now too
      expect([l.length, slips(l[0]), l[0].tags]).toEqual([1, 4, "PT-7K3QX, PT-ABCDE"]);
      expect(addSlip(l, slip())).toBe("same"); // a second tap
      day("2027-01-20");
      expect(addSlip(l, slip())).toBe("noted"); // the same list a month later
      expect([slips(l[0]), l[0].nextFollowUp]).toEqual([5, "2027-01-20"]);
    });

    it("opens a won customer again, so the new list shows as due", () => {
      const l = [fair()];
      l[0].stage = "Won";
      addSlip(l, slip({ phone: "9840000001" }));
      expect([l[0].stage, dueState(l[0])]).toEqual(["Contacted", "today"]);
    });

    it("brings back a slip we had written off when the buyer tries again", () => {
      const l: Lead[] = [];
      addSlip(l, slip());
      slipNeverCame(l, l[0].id, "me");
      expect([l[0].stage, l[0].flag]).toEqual(["Lost", ""]);
      addSlip(l, slip({ text: "1. Bath Mats" }));
      expect([l.length, l[0].stage, isUnconfirmed(l[0]), dueState(l[0])]).toEqual([1, "New lead", true, "today"]);
    });
  });

  it("stops taking slips when far too many wait unmatched", () => {
    const l = Array.from({ length: UNCONFIRMED_MAX }, () => newLead({ company: "x", flag: "Not confirmed: x" }));
    expect(addSlip(l, slip())).toBe("full");
  });

  it("answers a slip once, however many times the button is pressed", () => {
    const l: Lead[] = [];
    addSlip(l, { ref: "PT-7K3QX", text: "1. Peacock", name: "", phone: "", products: "" });
    const id = l[0].id, press = () => confirmSlip(l, id, { name: "Asha", phone: "9876543210" }, "me");
    expect([press(), press(), press()]).toEqual([id, id, id]);
    expect(l[0].activity.filter((a) => a.text === "Slip arrived on WhatsApp").length).toBe(1);
    expect(slipNeverCame(l, id, "me")).toBe(true);
    expect([l[0].stage, l[0].activity.length]).toEqual(["Requirement captured", 3]);
  });
  it("logs the same words from the same person once a minute, and different ones every time", () => {
    const l = newLead({ company: "A" });
    for (const text of ["Sent catalogue", "Sent catalogue", "Called"]) logOn(l, { channel: "Call", text }, "me");
    logOn(l, { channel: "Call", text: "Called" }, "you");
    const said = () => l.activity.map((a) => a.text).filter((t) => !t.startsWith("Stage: "));
    expect(said()).toEqual(["Sent catalogue", "Called", "Called"]);
    l.activity[0].at = new Date(Date.now() - 61_000).toISOString();
    logOn(l, { channel: "Call", text: "Sent catalogue" }, "me");
    expect(said().length).toBe(4);
  });
});
