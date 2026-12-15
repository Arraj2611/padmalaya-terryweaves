"use server";
// Every action re-checks the session first: a server action is a public endpoint like any other.
import { headers } from "next/headers";
import { RedirectType, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { endSession, requireAdmin, startSession } from "@/lib/admin/auth";
import { attachSlipTo, confirmSlipLead, createLead, deleteActivity, deleteLead, importLeads, logActivity, logManyLeads, saveLead, slipNeverCameLead, undoManyLeads } from "@/lib/admin/leads";
import { CHANNELS, FIELDS, STAGES, isoDate, parseCsv, rowsToInputs, type LeadInput, type ManyResult } from "@/lib/admin/leads-model";
import { sendSignInLink } from "@/lib/admin/mailer";
import { addItem, deleteAddedItem, resetItem, saveChapterLead, saveItem, type ProductForm } from "@/lib/admin/products";
import { LINK_MINUTES, isAdminEmail, sessionSecret, signToken, verifyToken } from "@/lib/admin/session";
import { SITE } from "@/lib/site";

const s = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

// Saving on a page replaces it in the history, so the phone's Back goes to the list and not to the page before the save.
const stay = (url: string): never => redirect(url, RedirectType.replace);

/* ---------- signing in ---------- */

const recent = new Map<string, number>();

/** The address the sign-in link points at: never taken from the request's Host header on Vercel. */
async function origin(): Promise<string> {
  if (process.env.VERCEL_ENV === "production") return SITE.url;
  const branch = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  if (process.env.VERCEL_ENV === "preview" && branch) return `https://${branch}`;
  const h = await headers();
  return `http://${h.get("host") ?? "localhost:3000"}`;
}

export type LoginState = { sent?: boolean; error?: string };

export async function requestLink(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const email = s(fd, "email").trim().toLowerCase().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "That email address doesn't look right." };
  if (!sessionSecret()) return { error: "Sign-in isn't set up on this deployment yet (SESSION_SECRET is missing)." };
  // Same answer whether or not the address is allowed, so the form can't be used to find out who is.
  if (isAdminEmail(email) && Date.now() - (recent.get(email) ?? 0) > 60_000) {
    recent.set(email, Date.now());
    const token = await signToken({ k: "link", e: email, x: Date.now() + LINK_MINUTES * 60_000, n: crypto.randomUUID() });
    const r = await sendSignInLink(email, `${await origin()}/admin/auth?t=${encodeURIComponent(token)}`);
    if (r === "unavailable") return { error: "The sign-in email couldn't be sent from this deployment. Check RESEND_API_KEY." };
  }
  return { sent: true };
}

export async function confirmLink(fd: FormData) {
  const p = await verifyToken(s(fd, "t"), "link");
  if (!p || !isAdminEmail(p.e)) redirect("/admin/login?expired=1");
  await startSession(p.e);
  redirect("/admin");
}

export async function signOut() {
  await endSession();
  redirect("/admin/login");
}

/* ---------- leads ---------- */

const leadInput = (fd: FormData): LeadInput => {
  const input: LeadInput = {};
  for (const [k] of FIELDS) if (fd.has(k)) input[k] = s(fd, k);
  return input;
};

export async function addLeadAction(fd: FormData) {
  const me = await requireAdmin();
  const input = leadInput(fd);
  if (!input.company?.trim() && !input.contact?.trim()) stay("/admin/leads/new?error=name");
  const l = await createLead(input, me.email);
  stay(`/admin/leads/${l.id}?saved=1`);
}

export async function saveLeadAction(fd: FormData) {
  const me = await requireAdmin();
  const id = s(fd, "id");
  const l = await saveLead(id, leadInput(fd), me.email);
  if (!l) redirect("/admin/leads?gone=1");
  stay(`/admin/leads/${id}?saved=1`);
}

export async function logActivityAction(fd: FormData) {
  const me = await requireAdmin();
  const id = s(fd, "id");
  const next = fd.has("next") ? s(fd, "next") : undefined;
  await logActivity(id, { channel: s(fd, "channel") || "Note", text: s(fd, "text"), next, stage: s(fd, "stage") || undefined }, me.email);
  stay(`/admin/leads/${id}?logged=1#activity`);
}

export type ManyState = { done?: ManyResult & { batch: string; channel: string }; undone?: number; error?: string };

/** "Log for many": the same contact on every ticked lead, and its undo. */
export async function logManyAction(prev: ManyState, fd: FormData): Promise<ManyState> {
  const me = await requireAdmin();
  try {
    const undo = s(fd, "undo");
    if (undo) {
      const undone = await undoManyLeads(undo.slice(0, 40));
      revalidatePath("/admin", "layout");
      return { undone };
    }
    const ids = fd.getAll("lead").filter((v): v is string => typeof v === "string").slice(0, 12000);
    const channel = s(fd, "channel"), stage = s(fd, "stage"), next = s(fd, "next"), text = s(fd, "text").trim();
    if (!ids.length) return { error: "Tick at least one lead." };
    if (!text) return { error: "Write what you sent, so the history makes sense later." };
    if (!(CHANNELS as readonly string[]).includes(channel) || (stage && !(STAGES as readonly string[]).includes(stage))) return { error: "Pick how you contacted them." };
    const done = await logManyLeads(ids, { channel, text, stage: stage || undefined, next: isoDate(next) || undefined }, me.email);
    revalidatePath("/admin", "layout");
    return { done: { ...done, channel } };
  } catch (err) {
    console.error("log for many failed", err);
    return { ...prev, error: "That didn't save, so nothing changed. Try again in a minute." };
  }
}

/** On a slip lead: "Yes, it arrived" with a name and number, or "It never came". */
export async function slipAction(fd: FormData) {
  const me = await requireAdmin();
  const id = s(fd, "id");
  if (s(fd, "answer") === "no") {
    await slipNeverCameLead(id, me.email);
    stay("/admin/leads?flag=1&saved=1");
  }
  const to = await confirmSlipLead(id, { name: s(fd, "name").slice(0, 100), phone: s(fd, "phone").slice(0, 40) }, me.email);
  stay(to ? `/admin/leads/${to}?saved=1` : "/admin/leads?gone=1");
}

/** On any lead: attach the WhatsApp slip with this number. */
export async function attachSlipAction(fd: FormData) {
  const me = await requireAdmin();
  const id = s(fd, "id");
  const r = await attachSlipTo(id, s(fd, "code").slice(0, 12000), me.email);
  if (!r) redirect("/admin/leads?gone=1");
  stay(`/admin/leads/${id}?slip=${r.result}${r.other ? `&other=${encodeURIComponent(r.other)}` : ""}`);
}

export async function deleteActivityAction(fd: FormData) {
  await requireAdmin();
  const id = s(fd, "id");
  await deleteActivity(id, s(fd, "activity"));
  stay(`/admin/leads/${id}#activity`);
}

export async function deleteLeadAction(fd: FormData) {
  await requireAdmin();
  if (s(fd, "confirm") !== "delete") stay(`/admin/leads/${s(fd, "id")}?confirm=1`);
  await deleteLead(s(fd, "id"));
  stay("/admin/leads?deleted=1");
}

export type ImportState = { done?: { added: number; updated: number; skipped: number }; unknown?: string[]; error?: string };

export async function importAction(_prev: ImportState, fd: FormData): Promise<ImportState> {
  const me = await requireAdmin();
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return { error: "Choose a CSV file first." };
  if (f.size > 3_000_000) return { error: "That file is over 3 MB. Split it and import the parts." };
  if (/\.xlsx?$/i.test(f.name)) return { error: "Save the sheet as CSV first (File, Save as, CSV UTF-8), then import that." };
  const { inputs, unknown } = rowsToInputs(parseCsv(await f.text()));
  if (!inputs.length) return { error: "No rows with a company, contact or mobile were found. Is the first row the headings?" };
  const source = s(fd, "source").trim().slice(0, 80) || f.name.replace(/\.csv$/i, "");
  try {
    const done = await importLeads(inputs, me.email, source);
    revalidatePath("/admin", "layout");
    return { done, unknown };
  } catch (err) {
    console.error("import failed", err);
    return { error: "The import didn't save, so nothing changed. Try again in a minute; importing the same file twice never makes duplicates." };
  }
}

/* ---------- products ---------- */

const productForm = (fd: FormData): ProductForm => ({
  name: s(fd, "name"), pile: s(fd, "pile"), desc: s(fd, "desc"), note: s(fd, "note"), sizesText: s(fd, "sizesText"),
  product: s(fd, "product"), hidden: s(fd, "hidden") === "on", order: s(fd, "order"), photo: s(fd, "photo"),
});

const refreshCatalogue = () => revalidatePath("/catalogue");

export async function saveProductAction(fd: FormData) {
  await requireAdmin();
  const id = s(fd, "id");
  const ok = await saveItem(id, productForm(fd));
  if (!ok) redirect("/admin/products?gone=1");
  refreshCatalogue();
  stay(`/admin/products/${id}?saved=1`);
}

export async function addProductAction(fd: FormData) {
  await requireAdmin();
  const kind = s(fd, "kind");
  const r = await addItem(kind, productForm(fd));
  if ("error" in r) redirect(`/admin/products/new?kind=${encodeURIComponent(kind)}&error=${encodeURIComponent(r.error)}`);
  refreshCatalogue();
  redirect(`/admin/products/${r.id}?saved=1`);
}

export async function resetProductAction(fd: FormData) {
  await requireAdmin();
  const id = s(fd, "id");
  await resetItem(id);
  refreshCatalogue();
  stay(`/admin/products/${id}?reset=1`);
}

export async function deleteProductAction(fd: FormData) {
  await requireAdmin();
  if (s(fd, "confirm") !== "delete") stay(`/admin/products/${s(fd, "id")}?confirm=1`);
  await deleteAddedItem(s(fd, "id"));
  refreshCatalogue();
  redirect("/admin/products?deleted=1");
}

export async function saveChapterAction(fd: FormData) {
  await requireAdmin();
  await saveChapterLead(s(fd, "kind"), s(fd, "lead"));
  refreshCatalogue();
  stay(`/admin/products?saved=1#${s(fd, "kind")}`);
}
