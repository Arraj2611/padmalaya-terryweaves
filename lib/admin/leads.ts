import "server-only";
import { cookies } from "next/headers";
import { readRecent, update } from "./store";
import { EMPTY_LEADS, addSlip, applyInput, attachSlip, confirmSlip, hotValue, isHot, logMany, logOn, newActivity, newLead, reopen, sameLead, slipNeverCame, todayIST, undoMany, type Contact, type Lead, type LeadInput, type LeadsDoc, type ManyResult, type WhatsAppSlip } from "./leads-model";

const PATH = "crm/leads.json";

export async function listLeads(): Promise<Lead[]> {
  // Read fresh, except in the moment after a save, when this server still holds exactly what it wrote.
  const since = Number((await cookies()).get(REV)?.value) || 0;
  return (await readRecent<LeadsDoc>(PATH, EMPTY_LEADS, 2_000, since)).leads;
}

const REV = "pt_rev";
/** A save from the admin. Notes when it happened, so your next page never shows the leads as they were before it. */
async function change<R>(f: (doc: LeadsDoc) => R): Promise<R> {
  const r = await update<LeadsDoc, R>(PATH, EMPTY_LEADS, f);
  (await cookies()).set(REV, String(Date.now() - 1), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin", maxAge: 600 });
  return r;
}

export async function getLead(id: string): Promise<Lead | null> {
  return (await listLeads()).find((l) => l.id === id) ?? null;
}

export async function createLead(input: LeadInput, by: string): Promise<Lead> {
  return change((doc) => {
    const l = newLead(input);
    const twin = doc.leads.find((x) => Date.now() - Date.parse(x.createdAt) < 60_000 && x.company === l.company && x.contact === l.contact && x.mobile === l.mobile);
    if (twin) return twin; // the button pressed twice
    l.activity.push(newActivity(by, "Note", "Lead added"));
    doc.leads.push(l);
    return l;
  });
}

/** Saves the fields given, and logs stage changes. Returns null when the lead no longer exists. */
export async function saveLead(id: string, input: LeadInput, by: string): Promise<Lead | null> {
  return change((doc) => {
    const l = doc.leads.find((x) => x.id === id);
    if (!l) return null;
    const stage = l.stage;
    applyInput(l, input);
    if (l.stage !== stage) l.activity.push(newActivity(by, "Note", `Stage: ${stage} → ${l.stage}`));
    l.updatedAt = new Date().toISOString();
    return l;
  });
}

/** Logs a contact or a note; a contact also sets last contact and, if given, the next follow-up. */
export async function logActivity(id: string, a: Contact, by: string) {
  return change((doc) => {
    const l = doc.leads.find((x) => x.id === id);
    if (!l) return null;
    logOn(l, a, by);
    return l;
  });
}

/** One message logged on many leads, in a single save. */
export async function logManyLeads(ids: string[], a: Contact, by: string): Promise<ManyResult & { batch: string }> {
  const batch = crypto.randomUUID().slice(0, 12);
  return { ...(await change((doc) => logMany(doc.leads, ids, a, by, batch))), batch };
}
export const undoManyLeads = (batch: string) => change((doc) => undoMany(doc.leads, batch));

export async function deleteActivity(id: string, activityId: string) {
  await change((doc) => {
    const l = doc.leads.find((x) => x.id === id);
    if (l) l.activity = l.activity.filter((a) => a.id !== activityId);
  });
}

export async function deleteLead(id: string) {
  await change((doc) => {
    doc.leads = doc.leads.filter((l) => l.id !== id);
  });
}

export type ImportResult = { added: number; updated: number; skipped: number };

/** Adds new leads; a row matching an existing lead fills only its empty fields (never overwrites your edits). */
export async function importLeads(inputs: LeadInput[], by: string, source: string): Promise<ImportResult> {
  return change((doc) => {
    const r: ImportResult = { added: 0, updated: 0, skipped: 0 };
    for (const input of inputs.slice(0, 12000)) {
      const match = doc.leads.find((l) => sameLead(l, input));
      if (match) {
        const fill: LeadInput = {};
        for (const [k, v] of Object.entries(input) as [keyof LeadInput, string][]) {
          const have = String(match[k] ?? "").trim();
          if (v && !have) fill[k] = v;
          // New notes from a second card or a later import are added below the old ones, never lost.
          else if (k === "notes" && v && !have.includes(v.trim())) fill.notes = `${have}\n${v.trim()}`;
          // A tick on a later card makes an existing lead Hot.
          else if (k === "hot" && hotValue(v) === "Yes" && !isHot(match)) fill.hot = "Yes";
        }
        if (Object.keys(fill).length) {
          applyInput(match, fill);
          match.updatedAt = new Date().toISOString();
          r.updated++;
        } else r.skipped++;
        continue;
      }
      const l = newLead({ source, ...input });
      l.activity.push(newActivity(by, "Note", `Imported from ${source}`));
      doc.leads.push(l);
      r.added++;
    }
    return r;
  });
}

/** A website enquiry becomes a lead (or a note on the existing lead with that mobile or email). Never throws. */
export async function recordEnquiry(e: { name: string; company: string; email: string; phone: string; city?: string; product?: string; message: string; type: string }) {
  try {
    const preview = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
    const source = preview ? "Website enquiry (preview test)" : "Website enquiry";
    const input: LeadInput = {
      company: e.company || e.name, contact: e.name, email: e.email, mobile: e.phone, city: e.city ?? "",
      products: e.product ?? "", source, nextFollowUp: todayIST(), whatsappOk: "Yes",
    };
    const text = `${e.type === "order" ? "Order enquiry" : "Website message"}: ${e.message}`.slice(0, 12000);
    await update<LeadsDoc>(PATH, EMPTY_LEADS, (doc) => {
      const match = doc.leads.find((l) => sameLead(l, input));
      if (match) {
        match.activity.push(newActivity("website", "Email", text));
        reopen(match);
        if (!match.nextFollowUp || match.nextFollowUp > todayIST()) match.nextFollowUp = todayIST();
        match.updatedAt = new Date().toISOString();
        return;
      }
      const l = newLead(input);
      l.activity.push(newActivity("website", "Email", text));
      doc.leads.push(l);
    });
  } catch (err) {
    console.error("Could not record the enquiry as a lead", err);
  }
}

/** A slip taken to WhatsApp from the catalogue (see addSlip). Never throws: the buyer is already on their way. */
export async function recordSlip(s: WhatsAppSlip) {
  try {
    const preview = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production";
    const r = await update<LeadsDoc, string>(PATH, EMPTY_LEADS, (doc) => addSlip(doc.leads, s, preview ? "Website WhatsApp slip (preview test)" : undefined));
    if (r === "full") console.error("Too many unconfirmed WhatsApp slips; new ones are being dropped");
  } catch (err) {
    console.error("Could not record the WhatsApp slip", err);
  }
}
export const confirmSlipLead = (id: string, who: { name: string; phone: string }, by: string) =>
  change((doc) => confirmSlip(doc.leads, id, who, by));
export const attachSlipTo = (id: string, code: string, by: string) =>
  change((doc) => attachSlip(doc.leads, id, code, by));
export const slipNeverCameLead = (id: string, by: string) => change((doc) => slipNeverCame(doc.leads, id, by));
