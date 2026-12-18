// The lead tracker's data model, picklists and CSV format. No server imports: the admin's client forms use it too.

export const STAGES = ["New lead", "Contacted", "Requirement captured", "Sample sent", "Quotation sent", "Negotiation", "Won", "Lost"] as const;
export const SEGMENTS = [
  "Uniform manufacturer", "Hotel or resort", "Hospital or healthcare", "Distributor or wholesaler", "Retail brand",
  "Corporate gifting", "Exporter or buying house", "Supplier", "Other",
] as const;
export const GRADES = ["A", "B", "C"] as const;
export const WHATSAPP_OK = ["Yes", "No", "Ask"] as const;
export const CHANNELS = ["WhatsApp", "Call", "Email", "In person", "Note"] as const;
export const OPEN_STAGES: readonly string[] = STAGES.filter((s) => s !== "Won" && s !== "Lost");

/** What a lead looked like before it was logged with many others, so that can be undone. */
type Before = Pick<Lead, "stage" | "lastContact" | "lastContactBy" | "nextFollowUp" | "mailRound">;
export type Activity = { id: string; at: string; by: string; channel: string; text: string; batch?: string; was?: Before };

export type Lead = {
  id: string;
  company: string;
  contact: string;
  role: string;
  city: string;
  segment: string;
  mobile: string;
  email: string;
  whatsappOk: string;
  products: string;
  gsmSize: string;
  monthlyVolume: string;
  grade: string;
  hot?: string; // "Yes" when the visiting card carries a hand-drawn tick; such leads sort first
  stage: string;
  lastContact: string; // YYYY-MM-DD
  lastContactBy: string;
  nextFollowUp: string; // YYYY-MM-DD
  mailRound: string;
  source: string;
  tags: string;
  flag: string; // something to check before acting, shown highlighted
  notes: string;
  whatsappDraft: string;
  emailDraft: string;
  value: string; // expected order value in rupees, free text
  createdAt: string;
  updatedAt: string;
  activity: Activity[];
};

export type LeadsDoc = { v: 1; leads: Lead[] };
export const EMPTY_LEADS: LeadsDoc = { v: 1, leads: [] };

/** Editable fields, in form and CSV order, with their CSV headings. */
export const FIELDS: readonly (readonly [keyof Lead, string])[] = [
  ["company", "Company"], ["contact", "Contact name"], ["role", "Role"], ["city", "City"], ["segment", "Segment"],
  ["mobile", "Mobile"], ["email", "Email"], ["whatsappOk", "WhatsApp OK?"], ["products", "Products of interest"],
  ["gsmSize", "GSM / size"], ["monthlyVolume", "Monthly volume (pcs)"], ["value", "Expected value (Rs)"], ["grade", "Grade"], ["hot", "Hot"],
  ["stage", "Stage"], ["lastContact", "Last contact date"], ["lastContactBy", "Last contact by"],
  ["nextFollowUp", "Next follow-up date"], ["mailRound", "Mail round sent"], ["source", "Lead source"], ["tags", "Tags"],
  ["flag", "Check before acting"], ["notes", "Notes"], ["whatsappDraft", "WhatsApp draft"], ["emailDraft", "Email draft"],
];
export type LeadInput = Partial<Record<(typeof FIELDS)[number][0], string>>;

const LIMIT: Partial<Record<keyof Lead, number>> = { notes: 4000, whatsappDraft: 4000, emailDraft: 6000, flag: 600 };
export const clean = (k: keyof Lead, v: unknown) =>
  (typeof v === "string" ? v : v == null ? "" : String(v)).replace(/\r\n/g, "\n").trim().slice(0, LIMIT[k] ?? 300);

/** Accepts 2026-12-14, 14/12/2026, 14-12-2026 or an Excel date; returns YYYY-MM-DD or "". */
export function isoDate(v: unknown): string {
  if (v == null || v === "") return "";
  if (v instanceof Date && !isNaN(+v)) return v.toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  if (/^\d{5}$/.test(s)) return new Date(Date.UTC(1899, 11, 30) + Number(s) * 864e5).toISOString().slice(0, 10);
  return "";
}

/** Indian mobiles as +91XXXXXXXXXX; anything else kept as typed. */
export function phone(v: unknown): string {
  const s = String(v ?? "").trim();
  const d = s.replace(/\D/g, "");
  if (d.length === 10 && /^[6-9]/.test(d)) return `+91${d}`;
  if (d.length === 11 && /^0[6-9]/.test(d)) return `+91${d.slice(1)}`;
  if (d.length === 12 && d.startsWith("91")) return `+${d}`;
  return s.slice(0, 40);
}

/** "Yes" for yes, true, 1, hot, a tick mark or similar; "" otherwise. */
export function hotValue(v: unknown): string {
  const s = String(v ?? "").trim().toLowerCase();
  return /^(yes|y|true|1|hot|✓|✔|☑|tick|ticked)$/.test(s) ? "Yes" : "";
}
export const isHot = (l: Pick<Lead, "hot">) => l.hot === "Yes";
/** Hot leads first; keeps the existing order otherwise (Array.sort is stable). */
export const hotFirst = (a: Pick<Lead, "hot">, b: Pick<Lead, "hot">) => Number(isHot(b)) - Number(isHot(a));

export const DATE_FIELDS = new Set<keyof Lead>(["lastContact", "nextFollowUp"]);

export function applyInput(l: Lead, input: LeadInput) {
  for (const [k] of FIELDS) {
    if (!(k in input)) continue;
    const raw = input[k];
    (l as Record<string, unknown>)[k] = DATE_FIELDS.has(k) ? isoDate(raw) : k === "mobile" ? phone(raw) : k === "hot" ? hotValue(raw) : clean(k, raw);
  }
}

export function newLead(input: LeadInput, now = new Date()): Lead {
  const l: Lead = {
    id: crypto.randomUUID().slice(0, 8),
    company: "", contact: "", role: "", city: "", segment: "Other", mobile: "", email: "", whatsappOk: "Ask",
    products: "", gsmSize: "", monthlyVolume: "", grade: "", hot: "", stage: "New lead", lastContact: "", lastContactBy: "",
    nextFollowUp: "", mailRound: "0", source: "", tags: "", flag: "", notes: "", whatsappDraft: "", emailDraft: "", value: "",
    createdAt: now.toISOString(), updatedAt: now.toISOString(), activity: [],
  };
  applyInput(l, input);
  return l;
}

/** Today in India, as YYYY-MM-DD: follow-ups are due by the Solapur calendar, not UTC. */
export const todayIST = (now = new Date()) => new Date(now.getTime() + 5.5 * 36e5).toISOString().slice(0, 10);

export type Due = "overdue" | "today" | "soon" | "later" | "none";
export function dueState(l: Pick<Lead, "nextFollowUp" | "stage">, today = todayIST()): Due {
  if (!l.nextFollowUp || !OPEN_STAGES.includes(l.stage)) return "none";
  if (l.nextFollowUp < today) return "overdue";
  if (l.nextFollowUp === today) return "today";
  const in3 = new Date(Date.parse(today) + 3 * 864e5).toISOString().slice(0, 10);
  return l.nextFollowUp <= in3 ? "soon" : "later";
}

export const newActivity = (by: string, channel: string, text: string): Activity =>
  ({ id: crypto.randomUUID().slice(0, 8), at: new Date().toISOString(), by, channel, text: text.slice(0, 12000) });

export type Contact = { channel: string; text: string; next?: string; stage?: string };

/** Logs a contact or a note on a lead; a contact also sets last contact and moves a new lead to Contacted. */
export function logOn(l: Lead, a: Contact, by: string) {
  const text = a.text.trim() || (a.channel === "Note" ? "" : `${a.channel} contact`);
  // the same thing from the same person within a minute is one tap pressed twice
  const twice = l.activity.some((x) => x.by === by && x.channel === a.channel && x.text === text && Date.now() - Date.parse(x.at) < 60_000);
  if (text && !twice) l.activity.push(newActivity(by, a.channel, text));
  if (a.channel !== "Note") {
    l.lastContact = todayIST();
    l.lastContactBy = a.channel;
    if (l.stage === "New lead" && !a.stage) {
      l.activity.push(newActivity(by, "Note", "Stage: New lead → Contacted"));
      l.stage = "Contacted";
    }
  }
  if (a.stage && a.stage !== l.stage) {
    l.activity.push(newActivity(by, "Note", `Stage: ${l.stage} → ${a.stage}`));
    l.stage = a.stage;
  }
  if (a.next !== undefined) applyInput(l, { nextFollowUp: a.next });
  l.updatedAt = new Date().toISOString();
}

/** Why a lead can't have had a message on this channel, or "". */
export function cantReach(l: Pick<Lead, "mobile" | "email" | "whatsappOk">, channel: string): string {
  if (channel === "WhatsApp") return l.whatsappOk === "No" ? "Said no to WhatsApp" : waTo(l.mobile) ? "" : "No number";
  if (channel === "Call") return l.mobile ? "" : "No number";
  if (channel === "Email") return l.email ? "" : "No email";
  return "";
}
/** Suppliers start unticked when logging for many: a buyers' message doesn't go to them. */
export const isSupplier = (l: Pick<Lead, "segment" | "notes">) => l.segment === "Supplier" || /\bsupplier, not a buyer\b/i.test(l.notes);

export type ManyResult = { logged: number; unreachable: number; already: number };

/** Logs one message on many leads at once. Pressing twice on the same day doesn't log it twice. */
export function logMany(leads: Lead[], ids: readonly string[], a: Contact, by: string, batch: string): ManyResult {
  const r: ManyResult = { logged: 0, unreachable: 0, already: 0 }, pick = new Set(ids), today = todayIST(), text = a.text.trim();
  for (const l of leads) {
    if (!pick.has(l.id)) continue;
    if (cantReach(l, a.channel)) { r.unreachable++; continue; }
    if (l.activity.some((x) => x.channel === a.channel && x.text === text && todayIST(new Date(x.at)) === today)) { r.already++; continue; }
    const was: Before = { stage: l.stage, lastContact: l.lastContact, lastContactBy: l.lastContactBy, nextFollowUp: l.nextFollowUp, mailRound: l.mailRound };
    const n = l.activity.length;
    logOn(l, a, by);
    if (a.channel === "Email") l.mailRound = String((Number(l.mailRound) || 0) + 1);
    for (const x of l.activity.slice(n)) x.batch = batch;
    if (l.activity[n]) l.activity[n].was = was;
    r.logged++;
  }
  return r;
}

/** Takes back a logMany. A lead someone has worked on since keeps its stage and dates and only loses the entry. */
export function undoMany(leads: Lead[], batch: string): number {
  let n = 0;
  for (const l of leads) {
    const first = l.activity.find((x) => x.batch === batch && x.was);
    if (!first) continue;
    const untouched = l.activity.at(-1)?.batch === batch;
    l.activity = l.activity.filter((x) => x.batch !== batch);
    if (untouched) Object.assign(l, first.was);
    l.updatedAt = new Date().toISOString();
    n++;
  }
  return n;
}

export type WhatsAppSlip = { ref: string; text: string; name: string; phone: string; products: string };
const SLIP_NAME = "WhatsApp slip ";
/** Slips nobody has matched to a chat yet. More than this and something is filling the list, so new ones are dropped. */
export const UNCONFIRMED_MAX = 300;
export const isUnconfirmed = (l: Pick<Lead, "flag">) => l.flag.startsWith("Not confirmed:");
const notConfirmed = (ref: string) => `Not confirmed: look for "Slip no. ${ref}" in WhatsApp. They opened WhatsApp, but may not have pressed send.`;
const NEVER_CAME = "The slip never came on WhatsApp.";

/** A won or lost customer asking again is open again, or the new enquiry would never show as due. */
export function reopen(l: Lead) {
  if (l.stage !== "Won" && l.stage !== "Lost") return;
  l.activity.push(newActivity("website", "Note", `Stage: ${l.stage} → Contacted (asked again)`));
  l.stage = "Contacted";
}
const realMobile = (v: string) => (/^\+\d{10,15}$/.test(phone(v)) ? phone(v) : "");

/**
 * A buyer tapped "Send on WhatsApp". The website can't see whether the message was sent, or by whom, so the lead waits as
 * "Not confirmed" until someone matches its slip number to the chat. A number we already know adds a note to that lead.
 */
export function addSlip(leads: Lead[], s: WhatsAppSlip, source = "Website WhatsApp slip"): "new" | "noted" | "same" | "full" {
  const mobile = realMobile(s.phone), name = s.name.trim().slice(0, 100), text = `${SLIP_NAME}${s.ref}:\n${s.text}`;
  let l = leads.find((x) => x.tags.split(/,\s*/).includes(s.ref));
  if (!l && mobile) {
    l = leads.find((x) => sameLead(x, { mobile }));
    if (l) l.tags = [l.tags, s.ref].filter(Boolean).join(", ");
  }
  if (!l) {
    if (leads.filter(isUnconfirmed).length >= UNCONFIRMED_MAX) return "full";
    l = newLead({
      company: name || SLIP_NAME + s.ref, contact: name, mobile, products: s.products, source, tags: s.ref, nextFollowUp: todayIST(), whatsappOk: mobile ? "Yes" : "Ask",
      flag: notConfirmed(s.ref),
    });
    l.activity.push(newActivity("website", "WhatsApp", text));
    leads.push(l);
    return "new";
  }
  if (isUnconfirmed(l)) {
    if (name && !l.contact) applyInput(l, { contact: name, company: l.company.startsWith(SLIP_NAME) ? name : l.company });
    if (mobile && !l.mobile) applyInput(l, { mobile, whatsappOk: "Yes" });
  }
  // the same list again on the same day is a second tap; on another day it is a repeat order
  if (l.activity.some((a) => a.by === "website" && a.text === text && todayIST(new Date(a.at)) === todayIST())) return "same";
  if (l.stage === "Lost" && !l.flag && l.activity.some((a) => a.text === NEVER_CAME)) {
    l.stage = "New lead"; // we had written this buyer's slip off: wait for a match again
    l.flag = notConfirmed(s.ref);
  } else reopen(l);
  l.activity.push(newActivity("website", "WhatsApp", text));
  l.nextFollowUp = todayIST();
  l.updatedAt = new Date().toISOString();
  return "noted";
}

/** Moves a waiting slip onto a lead and logs that it arrived; the lead's own details always win. */
function joinSlip(leads: Lead[], slip: Lead, lead: Lead, by: string) {
  lead.activity.push(...slip.activity);
  lead.activity.sort((a, b) => a.at.localeCompare(b.at));
  lead.tags = [lead.tags, slip.tags].filter(Boolean).join(", ");
  for (const k of ["products", "contact", "mobile"] as const) if (!lead[k]) lead[k] = slip[k];
  leads.splice(leads.indexOf(slip), 1);
  arrived(lead, by);
}
function arrived(l: Lead, by: string) {
  const early = l.stage === "New lead" || l.stage === "Contacted";
  logOn(l, { channel: "WhatsApp", text: "Slip arrived on WhatsApp", stage: early ? "Requirement captured" : undefined, next: todayIST() }, by);
}

/** The slip number in whatever was typed or pasted: "pt 7k3qx", "7K3QX" or the buyer's whole message. "" when there is none. */
export function slipRef(v: string): string {
  const s = v.toUpperCase(), set = "[2-9A-HJKMNP-Z]{5}";
  const m = s.match(new RegExp(`\\bPT[\\s-]*(${set})\\b`)) ?? s.trim().match(new RegExp(`^(${set})$`));
  return m ? `PT-${m[1]}` : "";
}

export type Attach = "attached" | "already" | "elsewhere" | "missing" | "nocode";
/** From a lead's page: attaches the slip with this number. A slip that someone else's lead already has is left there. */
export function attachSlip(leads: Lead[], id: string, code: string, by: string): { result: Attach; other?: string } | null {
  const lead = leads.find((x) => x.id === id);
  if (!lead) return null;
  const ref = slipRef(code);
  if (!ref) return { result: "nocode" };
  const at = leads.find((x) => x.tags.split(/,\s*/).includes(ref));
  if (!at) return { result: "missing" };
  if (at === lead) return { result: "already" };
  if (!isUnconfirmed(at)) return { result: "elsewhere", other: at.company || at.contact };
  joinSlip(leads, at, lead, by);
  return { result: "attached" };
}

/** The slip never turned up: closes the lead. If the buyer sends another list later, addSlip opens it again. */
export function slipNeverCame(leads: Lead[], id: string, by: string): boolean {
  const l = leads.find((x) => x.id === id);
  if (!l) return false;
  if (!isUnconfirmed(l)) return true;
  l.flag = "";
  logOn(l, { channel: "Note", text: NEVER_CAME, stage: "Lost", next: "" }, by);
  return true;
}

/** The slip did arrive on WhatsApp: puts a name and number to it, or joins it to the lead that already has that number. Returns the lead to show. */
export function confirmSlip(leads: Lead[], id: string, who: { name: string; phone: string }, by: string): string | null {
  const l = leads.find((x) => x.id === id);
  if (!l) return null;
  if (!isUnconfirmed(l)) return l.id; // already answered: a second press changes nothing
  const mobile = phone(who.phone) || l.mobile, name = who.name.trim() || l.contact;
  const known = leads.find((x) => x.id !== id && !isUnconfirmed(x) && sameLead(x, { mobile }));
  if (known) {
    joinSlip(leads, l, known, by);
    return known.id;
  }
  applyInput(l, { contact: name, mobile, flag: "", whatsappOk: "Yes", ...(name && l.company.startsWith(SLIP_NAME) ? { company: name } : {}) });
  arrived(l, by);
  return l.id;
}

/** wa.me link for a lead's mobile, with optional text. */
export function waTo(mobile: string, text = ""): string | null {
  const d = mobile.replace(/\D/g, "");
  if (d.length < 10) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/* ---------- CSV ---------- */

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const csvCell = (v: string) => {
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; // stop spreadsheet formula injection when the export is opened in Excel
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(leads: readonly Lead[]): string {
  const head = [...FIELDS.map(([, h]) => h), "Created", "Updated", "Activity"];
  const lines = leads.map((l) => [
    ...FIELDS.map(([k]) => String(l[k] ?? "")), l.createdAt, l.updatedAt,
    l.activity.map((a) => `${a.at.slice(0, 10)} ${a.channel}: ${a.text}`).join("\n"),
  ]);
  return "﻿" + [head, ...lines].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

const norm = (h: string) => h.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const ALIASES: Record<string, keyof Lead> = {
  "company name": "company", "first name": "contact", "contact": "contact", "name": "contact", "mobile": "mobile",
  "phone": "mobile", "whatsapp opt in": "whatsappOk", "whatsapp ok": "whatsappOk", "next follow up": "nextFollowUp",
  "next follow up date": "nextFollowUp", "fair notes": "notes", "notes": "notes", "lead grade": "grade", "hot lead": "hot", "hot": "hot",
  "first whatsapp": "whatsappDraft", "whatsapp draft": "whatsappDraft", "lead source": "source", "source": "source",
  "check before sending": "flag", "check before acting": "flag", "gsm": "gsmSize", "amount": "value",
};

/** Maps a CSV's header row to lead fields. Unknown columns are ignored and reported. */
export function mapHeaders(header: readonly string[]): { map: (keyof Lead | null)[]; unknown: string[] } {
  const byHeading = new Map(FIELDS.map(([k, h]) => [norm(h), k]));
  const unknown: string[] = [];
  const map = header.map((h) => {
    const n = norm(h);
    const k = byHeading.get(n) ?? ALIASES[n] ?? null;
    if (!k && h.trim()) unknown.push(h.trim());
    return k;
  });
  return { map, unknown };
}

export function rowsToInputs(rows: string[][]): { inputs: LeadInput[]; unknown: string[] } {
  if (!rows.length) return { inputs: [], unknown: [] };
  const { map, unknown } = mapHeaders(rows[0]);
  const inputs: LeadInput[] = [];
  for (const r of rows.slice(1)) {
    const input: LeadInput = {};
    map.forEach((k, i) => {
      if (!k || !(r[i] ?? "").trim()) return;
      const key = k as keyof LeadInput;
      input[key] = input[key] ? `${input[key]}\n${r[i]}` : r[i];
    });
    if (input.company || input.contact || input.mobile) inputs.push(input);
  }
  return { inputs, unknown };
}

/** Same mobile and a matching company, or the same email, means the same lead. Company names match when one, without
 * anything in brackets, contains the other ("Bhilosa" and "Bhilosa Industries"; "Sassle" and "Sassle (A Custom Print House)").
 * One mobile with a really different company stays two leads (an owner with two shops) unless the email is the same too. */
export function sameLead(a: Pick<Lead, "company" | "mobile" | "email">, b: LeadInput): boolean {
  const n = (s?: string) => (s ?? "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]/g, "");
  const m = (s?: string) => (s ?? "").replace(/\D/g, "").slice(-10);
  const e = (s?: string) => (s ?? "").trim().toLowerCase();
  if (b.email && a.email && e(a.email) === e(b.email)) return true;
  if (b.mobile && m(a.mobile) && m(a.mobile) === m(b.mobile)) {
    if (!b.company) return true;
    const x = n(a.company), y = n(b.company);
    if (x === y) return true;
    const [short, long] = x.length <= y.length ? [x, y] : [y, x];
    return short.length >= 4 && long.includes(short);
  }
  return false;
}
