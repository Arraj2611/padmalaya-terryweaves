// The leads list's filters, shared by the page and its CSV and Excel downloads so a download matches the screen.
import { dueState, todayIST, FIELDS, isHot, type Lead } from "./leads-model";
import type { Cell, Sheet } from "./xlsx";

export type LeadFilter = Partial<Record<"q" | "stage" | "segment" | "grade" | "due" | "flag" | "hot", string>>;
export const FILTER_KEYS = ["q", "stage", "segment", "grade", "due", "flag", "hot"] as const;
const RANK = { overdue: 0, today: 1, soon: 2, later: 3, none: 4 } as const;

export const filterFrom = (get: (k: string) => string | null | undefined): LeadFilter =>
  Object.fromEntries(FILTER_KEYS.map((k) => [k, get(k) || undefined]).filter(([, v]) => v));

export const filterQuery = (f: LeadFilter) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();

export function filterLeads(all: readonly Lead[], f: LeadFilter, today = todayIST()): Lead[] {
  const in7 = new Date(Date.parse(today) + 7 * 864e5).toISOString().slice(0, 10);
  const q = (f.q || "").trim().toLowerCase();
  const keep = (l: Lead) => {
    const due = dueState(l, today);
    const open = l.stage !== "Won" && l.stage !== "Lost";
    if (q && ![l.company, l.contact, l.city, l.mobile, l.email, l.products, l.notes, l.tags, l.source].join(" ").toLowerCase().includes(q)) return false;
    if (f.stage === "open" ? !open : f.stage && l.stage !== f.stage) return false;
    if (f.segment && (f.segment === "none" ? !!l.segment : l.segment !== f.segment)) return false;
    if (f.grade && l.grade !== f.grade) return false;
    if (f.flag && !l.flag) return false;
    if (f.hot && !isHot(l)) return false;
    if (f.due === "overdue" && due !== "overdue") return false;
    if (f.due === "today" && due !== "today") return false;
    if (f.due === "week" && !((due === "soon" || due === "later") && l.nextFollowUp <= in7)) return false;
    if (f.due === "none" && (!open || l.nextFollowUp)) return false;
    return true;
  };
  return all
    .filter(keep)
    .sort((a, b) => Number(isHot(b)) - Number(isHot(a)) || RANK[dueState(a, today)] - RANK[dueState(b, today)] || (a.nextFollowUp || "9").localeCompare(b.nextFollowUp || "9") || a.company.localeCompare(b.company));
}

const DUE_LABEL = { overdue: "Overdue", today: "Today", soon: "In 3 days", later: "Later", none: "" } as const;

/** One row per lead, every field, plus the follow-up state and the latest contact. */
export function leadsSheet(leads: readonly Lead[], name = "Leads", today = todayIST()): Sheet {
  const head: Cell[] = [...FIELDS.map(([, h]) => h), "Follow-up status", "Contacts logged", "Latest contact", "Added", "Last changed"];
  const rows = leads.map((l) => {
    const last = l.activity.at(-1);
    return [
      ...FIELDS.map(([k]) => (k === "monthlyVolume" || k === "value") && /^\d+$/.test(String(l[k])) ? Number(l[k]) : String(l[k] ?? "")),
      DUE_LABEL[dueState(l, today)], l.activity.length,
      last ? `${last.at.slice(0, 10)} ${last.channel}: ${last.text}` : "", l.createdAt.slice(0, 10), l.updatedAt.slice(0, 10),
    ] as Cell[];
  });
  const widths = head.map((h) => (h === "Notes" || h === "WhatsApp draft" || h === "Email draft" || h === "Latest contact" ? 50 : h === "Check before acting" ? 40 : undefined)) as number[];
  return { name, rows: [head, ...rows], widths };
}
