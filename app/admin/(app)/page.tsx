import Link from "next/link";
import { getAdmin } from "@/lib/admin/auth";
import { listLeads } from "@/lib/admin/leads";
import { GRADES, SEGMENTS, STAGES, dueState, hotFirst, isHot, todayIST, type Lead } from "@/lib/admin/leads-model";
import LeadRow from "@/components/admin/LeadRow";
import { CHANNEL_ICON, IAlert, ICal, IClock, IDownload, IFlame, IInbox, ITrophy, IUpload, IPlus, INote } from "@/components/admin/icons";
import { StageBadge, fmtTime } from "@/components/admin/ui";

function greeting() {
  const h = Number(new Date().toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function Dashboard() {
  const [me, leads] = await Promise.all([getAdmin(), listLeads()]);
  const name = (me?.email.split("@")[0] || "").replace(/^./, (c) => c.toUpperCase());
  const today = todayIST();
  const dateLine = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const withDue = leads.map((l) => ({ l, due: dueState(l, today) }));
  const overdue = withDue.filter((x) => x.due === "overdue");
  const dueToday = withDue.filter((x) => x.due === "today");
  const in7 = new Date(Date.parse(today) + 7 * 864e5).toISOString().slice(0, 10);
  const week = withDue.filter((x) => (x.due === "soon" || x.due === "later") && x.l.nextFollowUp <= in7).sort((a, b) => hotFirst(a.l, b.l) || a.l.nextFollowUp.localeCompare(b.l.nextFollowUp));
  const open = leads.filter((l) => l.stage !== "Won" && l.stage !== "Lost");
  const noFollowUp = open.filter((l) => !l.nextFollowUp);
  const won = leads.filter((l) => l.stage === "Won").length;
  const flagged = open.filter((l) => l.flag).length;
  const waiting = [...overdue, ...dueToday].sort((a, b) => hotFirst(a.l, b.l));
  const hot = open.filter(isHot).length;

  const count = (key: keyof Lead, v: string) => leads.filter((l) => (l[key] || "") === v).length;
  const max = Math.max(1, ...STAGES.map((s) => count("stage", s)));
  const recent = leads
    .flatMap((l) => l.activity.map((a) => ({ a, l })))
    .sort((x, y) => y.a.at.localeCompare(x.a.at))
    .slice(0, 6);

  if (!leads.length)
    return (
      <>
        <section className="hero">
          <div className="hero-damask" aria-hidden="true" />
          <p className="hero-kick">{greeting()}{name ? `, ${name}` : ""}</p>
          <h1 className="hero-h">Let&apos;s get your leads in</h1>
          <p className="hero-sub">Import the fair list, or add a lead by hand.</p>
          <div className="hero-acts">
            <Link className="btn gold" href="/admin/leads/import"><IUpload size={18} /> Import a CSV</Link>
            <Link className="btn ghost" href="/admin/leads/new"><IPlus size={18} /> Add a lead</Link>
          </div>
        </section>
      </>
    );

  const tiles = [
    { n: overdue.length, label: "Overdue", href: "/admin/leads?due=overdue", tone: "t-red", Icon: IAlert },
    { n: dueToday.length, label: "Due today", href: "/admin/leads?due=today", tone: "t-saffron", Icon: IFlame },
    { n: week.length, label: "Next 7 days", href: "/admin/leads?due=week", tone: "t-indigo", Icon: ICal },
    { n: open.length, label: "Open leads", href: "/admin/leads?stage=open", tone: "t-teal", Icon: IInbox },
    { n: noFollowUp.length, label: "No date set", href: "/admin/leads?due=none", tone: "t-plum", Icon: IClock },
    { n: won, label: "Won", href: "/admin/leads?stage=Won", tone: "t-green", Icon: ITrophy },
  ];

  return (
    <>
      <section className="hero">
        <div className="hero-damask" aria-hidden="true" />
        <div className="hero-top">
          <p className="hero-kick">{greeting()}{name ? `, ${name}` : ""}</p>
          <a className="hero-dl" href="/api/admin/workbook" title="Download the CRM workbook (Excel)"><IDownload size={18} /><span>Excel</span></a>
        </div>
        <p className="hero-date">{dateLine}</p>
        {waiting.length ? (
          <>
            <h1 className="hero-h"><span className="hero-n">{waiting.length}</span> follow-up{waiting.length === 1 ? "" : "s"} waiting</h1>
            <p className="hero-sub">
              {overdue.length ? `${overdue.length} overdue, ` : ""}{dueToday.length} due today{flagged ? ` · ${flagged} to check first` : ""}
            </p>
            <div className="hero-acts">
              <Link className="btn gold" href={`/admin/leads/${waiting[0].l.id}`}>Start with {waiting[0].l.company || waiting[0].l.contact}</Link>
              <Link className="btn ghost" href={overdue.length ? "/admin/leads?due=overdue" : "/admin/leads?due=today"}>See all</Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="hero-h">You&apos;re all caught up</h1>
            <p className="hero-sub">{week.length ? `${week.length} follow-up${week.length === 1 ? "" : "s"} coming up this week.` : "Nothing due this week."}</p>
          </>
        )}
      </section>

      <div className="tiles">
        {tiles.map(({ n, label, href, tone, Icon }) => (
          <Link key={label} href={href} className={`tile ${tone} ${n ? "" : "is-zero"}`}>
            <span className="tile-ic"><Icon size={18} /></span>
            <b>{n}</b>
            <span>{label}</span>
          </Link>
        ))}
      </div>

      <div className="cols">
        <section className="panel">
          <div className="panel-h">
            <h2>Up next</h2>
            {waiting.length > 8 && <Link href="/admin/leads?due=today" className="panel-more">All {waiting.length}</Link>}
          </div>
          {waiting.length ? (
            <ul className="lrows">{waiting.slice(0, 8).map(({ l, due }) => <LeadRow key={l.id} l={l} due={due} />)}</ul>
          ) : week.length ? (
            <ul className="lrows">{week.slice(0, 8).map(({ l, due }) => <LeadRow key={l.id} l={l} due={due} />)}</ul>
          ) : (
            <p className="empty">Nothing waiting. Leads you log get their next date here.</p>
          )}
        </section>

        <section className="panel">
          <div className="panel-h"><h2>Pipeline</h2><span className="panel-note">Tap a stage</span></div>
          <div className="pipe">
            {STAGES.map((s) => {
              const n = count("stage", s);
              return (
                <Link key={s} className="pipe-row" href={`/admin/leads?stage=${encodeURIComponent(s)}`} title={`${s}: ${n} lead${n === 1 ? "" : "s"}`}>
                  <StageBadge stage={s} />
                  <span className="pipe-track">
                    <i className={`pipe-bar ${n ? "" : "zero"} b-${STAGES.indexOf(s)}`} style={{ width: `${(n / max) * 82}%` }} />
                    <em>{n}</em>
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <div className="cols">
        <section className="panel">
          <div className="panel-h"><h2>Who they are</h2></div>
          <div className="segs">
            {[...SEGMENTS, ""].map((s) => {
              const n = count("segment", s);
              return n ? (
                <Link key={s || "none"} className="segp" href={`/admin/leads?segment=${encodeURIComponent(s || "none")}`}>
                  <span>{s || "No segment"}</span><b>{n}</b>
                </Link>
              ) : null;
            })}
          </div>
          <div className="grades">
            {hot ? (
              <Link href="/admin/leads?hot=1" className="grade g-hot"><b>{hot}</b><span>Hot (ticked)</span></Link>
            ) : null}
            {GRADES.map((g) => (
              <Link key={g} href={`/admin/leads?grade=${g}`} className={`grade g-${g}`}><b>{count("grade", g)}</b><span>Grade {g}</span></Link>
            ))}
            {flagged ? (
              <Link href="/admin/leads?flag=1" className="grade g-flag"><b>{flagged}</b><span>To check first</span></Link>
            ) : null}
          </div>
        </section>

        <section className="panel">
          <div className="panel-h"><h2>Recent activity</h2></div>
          {recent.length ? (
            <ul className="feed">
              {recent.map(({ a, l }) => {
                const Ic = CHANNEL_ICON[a.channel] || INote;
                return (
                  <li key={a.id}>
                    <span className={`feed-ic c-${a.channel.replace(/\s/g, "")}`}><Ic size={16} /></span>
                    <Link href={`/admin/leads/${l.id}#activity`} className="feed-txt">
                      <b>{l.company || l.contact}</b>
                      <span>{a.text ? a.text.slice(0, 80) + (a.text.length > 80 ? "…" : "") : a.channel}</span>
                    </Link>
                    <time>{fmtTime(a.at)}</time>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="empty">Nothing logged yet. Open a lead and log a call or message.</p>
          )}
        </section>
      </div>
    </>
  );
}
