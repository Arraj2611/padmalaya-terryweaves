import Link from "next/link";
import { listLeads } from "@/lib/admin/leads";
import { GRADES, SEGMENTS, STAGES, dueState, todayIST, waTo } from "@/lib/admin/leads-model";
import { filterFrom, filterLeads, filterQuery } from "@/lib/admin/lead-filter";
import { DueBadge, Notice, StageBadge } from "@/components/admin/ui";

type SP = Record<string, string | undefined>;

export default async function Leads({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const all = await listLeads();
  const today = todayIST();
  const f = filterFrom((k) => sp[k]);
  const leads = filterLeads(all, f, today);
  const qs = filterQuery(f);
  const filtered = qs.length > 0;

  return (
    <>
      <div className="adm-section" style={{ marginTop: 0 }}>
        <h1>Leads</h1>
        <div className="adm-acts" style={{ margin: 0 }}>
          <Link className="adm-btn" href="/admin/leads/new">Add a lead</Link>
          <Link className="adm-btn quiet" href="/admin/leads/import">Import CSV</Link>
          <a className="adm-btn quiet" href={`/api/admin/leads/export?format=xlsx${qs ? `&${qs}` : ""}`}>{filtered ? "Excel (these leads)" : "Excel"}</a>
          <a className="adm-btn quiet" href={`/api/admin/leads/export${qs ? `?${qs}` : ""}`}>CSV</a>
        </div>
      </div>
      <Notice sp={sp} />
      <form className="adm-filters" method="get">
        <label>Search<input name="q" defaultValue={sp.q} placeholder="Company, person, city, phone" /></label>
        <label>Stage
          <select name="stage" defaultValue={sp.stage || ""}>
            <option value="">Any</option><option value="open">All open</option>
            {STAGES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Segment
          <select name="segment" defaultValue={sp.segment || ""}>
            <option value="">Any</option>{SEGMENTS.map((s) => <option key={s}>{s}</option>)}<option value="none">Not set</option>
          </select>
        </label>
        <label>Grade
          <select name="grade" defaultValue={sp.grade || ""}><option value="">Any</option>{GRADES.map((g) => <option key={g}>{g}</option>)}</select>
        </label>
        <label>Follow-up
          <select name="due" defaultValue={sp.due || ""}>
            <option value="">Any</option><option value="overdue">Overdue</option><option value="today">Today</option>
            <option value="week">Next 7 days</option><option value="none">Open, no date</option>
          </select>
        </label>
        <button className="adm-btn" type="submit">Filter</button>
        {filtered && <Link className="adm-btn quiet" href="/admin/leads">Clear</Link>}
      </form>
      <p className="adm-muted">{leads.length} of {all.length} leads{sp.flag ? ", only those with something to check" : ""}.</p>
      {leads.length ? (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Company</th><th>Stage</th><th>Next follow-up</th><th>Segment</th><th>Grade</th><th>Contact</th></tr>
            </thead>
            <tbody>
              {leads.map((l) => {
                const wa = l.whatsappOk !== "No" ? waTo(l.mobile) : null;
                return (
                  <tr key={l.id} className={l.flag ? "flagged" : undefined}>
                    <td>
                      <Link href={`/admin/leads/${l.id}`}>{l.company || "(no company)"}</Link>
                      <br />
                      <small className="adm-muted">{[l.contact, l.city].filter(Boolean).join(", ")}</small>
                    </td>
                    <td><StageBadge stage={l.stage} /></td>
                    <td><DueBadge due={dueState(l, today)} date={l.nextFollowUp} /></td>
                    <td>{l.segment}</td>
                    <td>{l.grade}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {wa && <a href={wa} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                      {wa && l.mobile && " · "}
                      {l.mobile && <a href={`tel:${l.mobile.replace(/[^\d+]/g, "")}`}>Call</a>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="adm-empty">No leads match.</p>
      )}
    </>
  );
}
