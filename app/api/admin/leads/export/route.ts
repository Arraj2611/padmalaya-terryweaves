// The leads as CSV or Excel. Takes the same filters as the leads list, so the download matches what's on screen.
import { adminOrError } from "@/lib/admin/auth";
import { listLeads } from "@/lib/admin/leads";
import { toCsv, todayIST } from "@/lib/admin/leads-model";
import { filterFrom, filterLeads, filterQuery, leadsSheet } from "@/lib/admin/lead-filter";
import { xlsx, xlsxResponse } from "@/lib/admin/xlsx";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const me = await adminOrError(req);
  if (me instanceof Response) return me;
  const url = new URL(req.url);
  const f = filterFrom((k) => url.searchParams.get(k));
  const today = todayIST();
  const leads = filterLeads(await listLeads(), f, today);
  const name = `padmalaya-leads${filterQuery(f) ? "-filtered" : ""}-${today}`;
  if (url.searchParams.get("format") === "xlsx") return xlsxResponse(xlsx([leadsSheet(leads, "Leads", today)]), `${name}.xlsx`);
  return new Response(toCsv(leads), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"`, "Cache-Control": "private, no-store" },
  });
}
