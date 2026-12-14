import Link from "next/link";
import { listLeads } from "@/lib/admin/leads";
import { GRADES, SEGMENTS, STAGES, dueState, todayIST, type Lead } from "@/lib/admin/leads-model";
import { DueBadge, StageBadge, fmtTime } from "@/components/admin/ui";

export default async function Dashboard() {
  const leads = await listLeads();
  const today = todayIST();
  const withDue = leads.map((l) => ({ l, due: dueState(l, today) }));
  const overdue = withDue.filter((x) => x.due === "overdue");
  const dueToday = withDue.filter((x) => x.due === "today");
  const in7 = new Date(Date.parse(today) + 7 * 864e5).toISOString().slice(0, 10);
  const week = withDue.filter((x) => (x.due === "soon" || x.due === "later") && x.l.nextFollowUp <= in7);
  const open = leads.filter((l) => l.stage !== "Won" && l.stage !== "Lost");
  const noFollowUp = open.filter((l) => !l.nextFollowUp);
  const won = leads.filter((l) => l.stage === "Won").length;
  const flagged = open.filter((l) => l.flag).length;

  const count = (key: keyof Lead, v: string) => leads.filter((l) => (l[key] || "") === v).length;
  const max = Math.max(1, ...STAGES.map((s) => count("stage", s)));
  const recent = leads
    .flatMap((l) => l.activity.map((a) => ({ a, l })))
    .sort((x, y) => y.a.at.localeCompare(x.a.at))
    .slice(0, 8);

  const row = ({ l }: { l: Lead }) => (
    <li key={l.id}>
      <span>
        <Link href={`/admin/leads/${l.id}`}>{l.company || l.contact}</Link>
        <br />
        <small>{[l.contact, l.city].filter(Boolean).join(", ")}</small>
      </span>
      <DueBadge due={dueState(l, today)} date={l.nextFollowUp} />
    </li>
  );

  if (!leads.length)
    return (
      <>
        <h1>Dashboard</h1>
        <div className="adm-card">
          <p>No leads yet. Import the fair list or add one by hand.</p>
          <div className="adm-acts">
            <Link className="adm-btn" href="/admin/leads/import">Import a CSV</Link>
            <Link className="adm-btn quiet" href="/admin/leads/new">Add a lead</Link>
          </div>
        </div>
      </>
    );

  return (
    <>
      <div className="adm-section" style={{ marginTop: 0 }}>
        <h1 style={{ margin: 0 }}>Dashboard</h1>
        <a className="adm-btn quiet" href="/api/admin/workbook">Download CRM workbook (Excel)</a>
      </div>
      <p className="adm-sub">Follow-ups are counted in India time. Today is {new Date(`${today}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}.</p>
      <div className="adm-kpis">
        <Link className={`adm-kpi ${overdue.length ? "is-alert" : ""}`} href="/admin/leads?due=overdue"><b>{overdue.length}</b><span>Overdue follow-ups</span></Link>
        <Link className="adm-kpi" href="/admin/leads?due=today"><b>{dueToday.length}</b><span>Due today</span></Link>
        <Link className="adm-kpi" href="/admin/leads?due=week"><b>{week.length}</b><span>Due in the next 7 days</span></Link>
        <Link className="adm-kpi" href="/admin/leads?stage=open"><b>{open.length}</b><span>Open leads</span></Link>
        <Link className="adm-kpi" href="/admin/leads?due=none"><b>{noFollowUp.length}</b><span>Open, no follow-up date</span></Link>
        <Link className="adm-kpi" href="/admin/leads?stage=Won"><b>{won}</b><span>Won</span></Link>
      </div>
      <div className="adm-grid">
        <section className="adm-card">
          <h2>Overdue and due today</h2>
          {overdue.length + dueToday.length ? <ul className="adm-list">{[...overdue, ...dueToday].slice(0, 12).map(row)}</ul> : <p className="adm-empty">Nothing waiting.</p>}
        </section>
        <section className="adm-card">
          <h2>Next 7 days</h2>
          {week.length ? <ul className="adm-list">{week.sort((a, b) => a.l.nextFollowUp.localeCompare(b.l.nextFollowUp)).slice(0, 12).map(row)}</ul> : <p className="adm-empty">Nothing scheduled.</p>}
        </section>
      </div>
      <div className="adm-grid">
        <section className="adm-card">
          <h2>Pipeline</h2>
          <p className="adm-muted" style={{ marginTop: -6 }}>Leads at each stage. Tap a stage to see them.</p>
          <div className="adm-bars">
            {STAGES.map((s) => {
              const n = count("stage", s);
              return (
                <Link key={s} className="adm-bar" href={`/admin/leads?stage=${encodeURIComponent(s)}`} title={`${s}: ${n} lead${n === 1 ? "" : "s"}. Open the list`}>
                  <span>{s}</span>
                  <span className="track">
                    <i className={n ? "" : "zero"} style={{ width: `${(n / max) * 85}%` }} />
                    <em>{n}</em>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
        <section className="adm-card">
          <h2>By segment and grade</h2>
          <ul className="adm-list">
            {[...SEGMENTS, ""].map((s) => {
              const n = count("segment", s);
              return n ? (
                <li key={s || "none"}>
                  <Link href={`/admin/leads?segment=${encodeURIComponent(s || "none")}`}>{s || "No segment"}</Link>
                  <small>{n}</small>
                </li>
              ) : null;
            })}
          </ul>
          <p className="adm-muted">
            {GRADES.map((g) => (
              <Link key={g} href={`/admin/leads?grade=${g}`} style={{ marginRight: 14 }}>
                Grade {g}: {count("grade", g)}
              </Link>
            ))}
            {flagged ? <Link href="/admin/leads?flag=1">{flagged} to check before acting</Link> : null}
          </p>
        </section>
      </div>
      <section className="adm-card">
        <h2>Recent activity</h2>
        {recent.length ? (
          <ul className="adm-list">
            {recent.map(({ a, l }) => (
              <li key={a.id}>
                <span>
                  <Link href={`/admin/leads/${l.id}#activity`}>{l.company || l.contact}</Link>: {a.channel}
                  {a.text ? `, ${a.text.slice(0, 90)}${a.text.length > 90 ? "…" : ""}` : ""}
                </span>
                <small>{fmtTime(a.at)}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p className="adm-empty">Nothing logged yet. Open a lead and log a call or message.</p>
        )}
        <p className="adm-muted" style={{ marginTop: 10 }}>
          <StageBadge stage="New lead" /> leads move to Contacted by themselves when you log a call, WhatsApp or email.
        </p>
      </section>
    </>
  );
}
