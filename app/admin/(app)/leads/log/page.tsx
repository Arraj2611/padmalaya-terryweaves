import Link from "next/link";
import { listLeads } from "@/lib/admin/leads";
import { cantReach, isHot, isSupplier, todayIST } from "@/lib/admin/leads-model";
import { filterFrom, filterLeads, filterQuery } from "@/lib/admin/lead-filter";
import { IBack } from "@/components/admin/icons";
import { PageHead } from "@/components/admin/ui";
import LogMany from "@/components/admin/LogMany";

const WORDS: Record<string, string> = { hot: "Hot", flag: "To check", overdue: "Overdue", today: "Due today", week: "Due this week", none: "No date", open: "All open" };

export default async function LogForMany({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const f = filterFrom((k) => sp[k]), today = todayIST(), qs = filterQuery(f);
  const leads = filterLeads(await listLeads(), f, today);
  const shown = Object.entries(f).map(([k, v]) => (k === "q" ? `“${v}”` : WORDS[k] ?? WORDS[v] ?? v)).join(", ");
  const plus2 = new Date(Date.parse(today) + 2 * 864e5).toISOString().slice(0, 10);
  return (
    <>
      <Link href={`/admin/leads${qs ? `?${qs}` : ""}`} className="backlink"><IBack size={18} /> Leads</Link>
      <PageHead title="Log for many" sub={shown ? `Showing: ${shown}` : "Showing every lead. To log only some, filter the leads first."} />
      <LogMany next={plus2} leads={leads.map((l) => ({
        id: l.id, name: l.company || l.contact || "(no name)", sub: [l.company ? l.contact : "", l.city].filter(Boolean).join(" · "), stage: l.stage,
        hot: isHot(l), supplier: isSupplier(l), no: { WhatsApp: cantReach(l, "WhatsApp"), Call: cantReach(l, "Call"), Email: cantReach(l, "Email") },
      }))} />
    </>
  );
}
