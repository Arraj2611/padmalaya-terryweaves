import Link from "next/link";
import { listLeads } from "@/lib/admin/leads";
import { GRADES, SEGMENTS, STAGES, dueState, todayIST, waTo } from "@/lib/admin/leads-model";
import { filterFrom, filterLeads, filterQuery } from "@/lib/admin/lead-filter";
import { ListPlace } from "@/components/admin/Trail";
import LinkBusy from "@/components/admin/LinkBusy";
import Avatar from "@/components/admin/Avatar";
import { IDownload, IFilter, INote, IPhone, IPlus, ISearch, IUpload, IWhatsApp } from "@/components/admin/icons";
import { DueBadge, HotBadge, Notice, PageHead, StageBadge } from "@/components/admin/ui";

type SP = Record<string, string | undefined>;

const QUICK: { label: string; key: string; value: string }[] = [
  { label: "Hot", key: "hot", value: "1" },
  { label: "Overdue", key: "due", value: "overdue" },
  { label: "Today", key: "due", value: "today" },
  { label: "This week", key: "due", value: "week" },
  { label: "No date", key: "due", value: "none" },
  { label: "Open", key: "stage", value: "open" },
  { label: "Won", key: "stage", value: "Won" },
  { label: "To check", key: "flag", value: "1" },
];

export default async function Leads({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const all = await listLeads();
  const today = todayIST();
  const f = filterFrom((k) => sp[k]);
  const leads = filterLeads(all, f, today);
  const qs = filterQuery(f);
  const filtered = qs.length > 0;
  const more = !!(sp.segment || sp.grade || (sp.stage && sp.stage !== "open" && sp.stage !== "Won"));
  const quickHref = (key: string, value: string) => {
    const p = new URLSearchParams(qs);
    if (p.get(key) === value) p.delete(key);
    else p.set(key, value);
    const s = p.toString();
    return `/admin/leads${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <ListPlace />
      <PageHead title="Leads" sub={`${leads.length} of ${all.length}${filtered ? " shown" : ""}`}>
        <Link className="btn hide-m" href="/admin/leads/new"><IPlus size={18} /> Add</Link>
        <Link className="btn quiet" href="/admin/leads/import"><IUpload size={18} /> Import</Link>
        {leads.length > 0 && <Link className="btn quiet" href={`/admin/leads/log${qs ? `?${qs}` : ""}`} title="Log one message on all the leads shown"><INote size={18} /> Log for many</Link>}
        <a className="btn quiet" href={`/api/admin/leads/export?format=xlsx${qs ? `&${qs}` : ""}`} title={filtered ? "Download these leads as Excel" : "Download all leads as Excel"}>
          <IDownload size={18} /> Excel
        </a>
        <a className="btn quiet hide-m" href={`/api/admin/leads/export${qs ? `?${qs}` : ""}`}>CSV</a>
      </PageHead>
      <Notice sp={sp} />

      <form className="search" method="get" role="search">
        <ISearch size={18} />
        <input name="q" type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" defaultValue={sp.q} placeholder="Search company, person, city, phone" aria-label="Search leads" />
        {Object.entries(sp).map(([k, v]) => (k !== "q" && v && ["stage", "segment", "grade", "due", "flag", "hot"].includes(k) ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      </form>

      <div className="quick" role="list">
        {QUICK.map((c) => (
          <Link key={c.label} role="listitem" href={quickHref(c.key, c.value)} className={`qchip ${c.key === "hot" ? "qhot" : ""} ${sp[c.key] === c.value ? "on" : ""}`}>{c.label}<LinkBusy /></Link>
        ))}
        {filtered && <Link href="/admin/leads" className="qchip clear">Clear</Link>}
      </div>

      <details className="morefilters" open={more}>
        <summary><IFilter size={16} /> More filters</summary>
        <form className="filters" method="get">
          {sp.q && <input type="hidden" name="q" value={sp.q} />}
          {sp.due && <input type="hidden" name="due" value={sp.due} />}
          {sp.flag && <input type="hidden" name="flag" value={sp.flag} />}
          {sp.hot && <input type="hidden" name="hot" value={sp.hot} />}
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
          <button className="btn" type="submit">Apply</button>
        </form>
      </details>

      {leads.length ? (
        <>
          <ul className="lcards">
            {leads.map((l) => {
              const name = l.company || l.contact || "(no name)";
              const wa = l.whatsappOk !== "No" ? waTo(l.mobile) : null;
              return (
                <li key={l.id} className={`lcard ${l.flag ? "is-flag" : ""}`}>
                  <Link href={`/admin/leads/${l.id}`} className="lcard-main">
                    <Avatar name={name} size={44} /><LinkBusy />
                    <span className="lcard-txt">
                      <b>{name}</b>
                      <small>{[l.company ? l.contact : "", l.city].filter(Boolean).join(" · ")}</small>
                      <span className="lcard-meta">
                        <HotBadge l={l} />
                        <StageBadge stage={l.stage} />
                        <DueBadge due={dueState(l, today)} date={l.nextFollowUp} />
                        {l.grade && <span className={`gpill g-${l.grade}`}>{l.grade}</span>}
                      </span>
                    </span>
                  </Link>
                  <span className="lcard-acts">
                    {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="ibtn wa" aria-label={`WhatsApp ${name}`}><IWhatsApp size={20} /></a>}
                    {l.mobile && <a href={`tel:${l.mobile.replace(/[^\d+]/g, "")}`} className="ibtn" aria-label={`Call ${name}`}><IPhone size={19} /></a>}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="ltable">
            <table>
              <thead>
                <tr><th>Lead</th><th>Stage</th><th>Next follow-up</th><th>Segment</th><th>Grade</th><th aria-label="Contact" /></tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const name = l.company || l.contact || "(no name)";
                  const wa = l.whatsappOk !== "No" ? waTo(l.mobile) : null;
                  return (
                    <tr key={l.id} className={l.flag ? "is-flag" : undefined}>
                      <td>
                        <Link href={`/admin/leads/${l.id}`} className="ltable-name">
                          <Avatar name={name} size={34} /><LinkBusy />
                          <span><b>{name}</b><small>{[l.company ? l.contact : "", l.city].filter(Boolean).join(" · ")}</small></span>
                        </Link>
                      </td>
                      <td><HotBadge l={l} /><StageBadge stage={l.stage} /></td>
                      <td><DueBadge due={dueState(l, today)} date={l.nextFollowUp} /></td>
                      <td className="muted">{l.segment}</td>
                      <td>{l.grade && <span className={`gpill g-${l.grade}`}>{l.grade}</span>}</td>
                      <td className="ltable-acts">
                        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="ibtn wa" aria-label={`WhatsApp ${name}`}><IWhatsApp size={18} /></a>}
                        {l.mobile && <a href={`tel:${l.mobile.replace(/[^\d+]/g, "")}`} className="ibtn" aria-label={`Call ${name}`}><IPhone size={17} /></a>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="empty-card">
          <p><b>No leads match.</b></p>
          <p>Try another search, or <Link href="/admin/leads">clear the filters</Link>.</p>
        </div>
      )}
    </>
  );
}
