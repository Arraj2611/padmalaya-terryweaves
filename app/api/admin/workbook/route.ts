// The whole CRM in one Excel workbook: every lead, what's due, the pipeline in numbers and the contact history.
import { adminOrError } from "@/lib/admin/auth";
import { listLeads } from "@/lib/admin/leads";
import { GRADES, SEGMENTS, STAGES, dueState, todayIST, type Lead } from "@/lib/admin/leads-model";
import { filterLeads, leadsSheet } from "@/lib/admin/lead-filter";
import { xlsx, xlsxResponse, type Cell } from "@/lib/admin/xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ist = (iso: string) => new Date(new Date(iso).getTime() + 5.5 * 36e5).toISOString().slice(0, 16).replace("T", " ");

export async function GET(req: Request) {
  const me = await adminOrError(req);
  if (me instanceof Response) return me;
  const today = todayIST();
  const all = filterLeads(await listLeads(), {}, today);
  const in7 = new Date(Date.parse(today) + 7 * 864e5).toISOString().slice(0, 10);

  const due = all.filter((l) => { const d = dueState(l, today); return d === "overdue" || d === "today" || ((d === "soon" || d === "later") && l.nextFollowUp <= in7); });
  const followUps: Cell[][] = [
    ["When", "Follow-up date", "Company", "Contact", "Mobile", "Email", "Stage", "Grade", "Hot", "Last contact", "Check before acting", "Notes"],
    ...due.map((l) => {
      const d = dueState(l, today);
      return [d === "overdue" ? "Overdue" : d === "today" ? "Today" : "This week", l.nextFollowUp, l.company, l.contact, l.mobile, l.email, l.stage, l.grade, l.hot || "", l.lastContact, l.flag, l.notes];
    }),
  ];

  const count = (k: keyof Lead, v: string) => all.filter((l) => (l[k] || "") === v).length;
  const open = all.filter((l) => l.stage !== "Won" && l.stage !== "Lost");
  const summary: Cell[][] = [
    ["Padmalaya CRM summary", `as of ${today}`],
    [],
    ["Total leads", all.length],
    ["Open leads", open.length],
    ["Hot leads (ticked cards)", open.filter((l) => l.hot === "Yes").length],
    ["Overdue follow-ups", all.filter((l) => dueState(l, today) === "overdue").length],
    ["Due today", all.filter((l) => dueState(l, today) === "today").length],
    ["Open with no follow-up date", open.filter((l) => !l.nextFollowUp).length],
    ["Contacts logged", all.reduce((n, l) => n + l.activity.length, 0)],
    [],
    ["Stage", "Leads"], ...STAGES.map((s) => [s, count("stage", s)]),
    [],
    ["Segment", "Leads"], ...[...SEGMENTS, ""].map((s) => [s || "Not set", count("segment", s)]).filter((r) => r[1]),
    [],
    ["Grade", "Leads"], ...[...GRADES, ""].map((g) => [g || "Not set", count("grade", g)]),
  ];

  const history: Cell[][] = [
    ["When (India time)", "Company", "Contact", "How", "What happened", "By"],
    ...all.flatMap((l) => l.activity.map((a) => ({ a, l })))
      .sort((x, y) => y.a.at.localeCompare(x.a.at))
      .map(({ a, l }) => [ist(a.at), l.company, l.contact, a.channel, a.text, a.by]),
  ];

  return xlsxResponse(
    xlsx([
      { name: "Summary", rows: summary, widths: [30, 18], header: false },
      { name: "Follow-ups due", rows: followUps, widths: [11, 14, 30, 22, 16, 28, 18, 7, 6, 13, 40, 50] },
      leadsSheet(all, "All leads", today),
      { name: "Contact history", rows: history, widths: [17, 30, 22, 11, 60, 26] },
    ]),
    `padmalaya-crm-${today}.xlsx`,
  );
}
