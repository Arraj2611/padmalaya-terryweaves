import Link from "next/link";
import { notFound } from "next/navigation";
import { getLead } from "@/lib/admin/leads";
import { CHANNELS, STAGES, dueState, todayIST, waTo } from "@/lib/admin/leads-model";
import LeadForm from "@/components/admin/LeadForm";
import { DueBadge, Notice, StageBadge, fmt, fmtTime } from "@/components/admin/ui";
import { deleteActivityAction, deleteLeadAction, logActivityAction, saveLeadAction } from "../../../actions";

/** "Subject: …" on the draft's first line becomes the mail's subject. */
function splitEmail(draft: string) {
  const lines = draft.split("\n");
  const i = lines.findIndex((l) => l.trim());
  const m = i >= 0 ? lines[i].match(/^\s*subject\s*:\s*(.*)$/i) : null;
  if (!m) return { subject: "", body: draft };
  return { subject: m[1].trim(), body: lines.slice(i + 1).join("\n").replace(/^\s*\n/, "") };
}

export default async function LeadPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const l = await getLead(id);
  if (!l) notFound();
  const today = todayIST();
  const canWa = l.whatsappOk !== "No";
  const wa = canWa ? waTo(l.mobile) : null;
  const waDraft = canWa && l.whatsappDraft ? waTo(l.mobile, l.whatsappDraft) : null;
  const mail = l.emailDraft ? splitEmail(l.emailDraft) : null;
  const mailto = l.email
    ? `mailto:${encodeURIComponent(l.email)}${mail ? `?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}` : ""}`
    : null;
  const plus3 = new Date(Date.parse(today) + 3 * 864e5).toISOString().slice(0, 10);

  return (
    <>
      <p><Link href="/admin/leads">← Leads</Link></p>
      <h1>{l.company || l.contact}</h1>
      <p className="adm-sub">
        {[l.contact, l.role, l.city, l.segment].filter(Boolean).join(" · ")} <StageBadge stage={l.stage} />{" "}
        {l.grade && <span className="adm-badge">Grade {l.grade}</span>}
      </p>
      <Notice sp={sp} />
      {l.flag && <p className="adm-flag"><b>Check before acting:</b> {l.flag}</p>}
      {l.whatsappOk === "No" && <p className="adm-flag">This contact said no to WhatsApp.</p>}
      <div className="adm-acts">
        {waDraft && <a className="adm-btn wa" href={waDraft} target="_blank" rel="noopener noreferrer">WhatsApp with draft</a>}
        {wa && <a className={`adm-btn ${waDraft ? "quiet" : "wa"}`} href={wa} target="_blank" rel="noopener noreferrer">Open WhatsApp chat</a>}
        {l.mobile && <a className="adm-btn quiet" href={`tel:${l.mobile.replace(/[^\d+]/g, "")}`}>Call {l.mobile}</a>}
        {mailto && <a className="adm-btn quiet" href={mailto}>{mail ? "Email with draft" : "Email"}</a>}
      </div>
      <p className="adm-muted">These buttons only open WhatsApp, your phone or your mail app with the text filled in. Nothing is sent until you send it there.</p>

      <div className="adm-two">
        <div>
          <section className="adm-card" id="activity">
            <h2>Log a contact</h2>
            <form action={logActivityAction} className="adm-form">
              <input type="hidden" name="id" value={l.id} />
              <label>How
                <select name="channel" defaultValue="WhatsApp">{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
              </label>
              <label>Move stage to
                <select name="stage" defaultValue="">
                  <option value="">Keep {l.stage}</option>
                  {STAGES.filter((s) => s !== l.stage).map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <label>Next follow-up<input type="date" name="next" defaultValue={l.nextFollowUp > today ? l.nextFollowUp : plus3} /></label>
              <label className="wide">What happened<textarea name="text" rows={3} placeholder="Sent catalogue, asked for 400 GSM samples…" /></label>
              <div className="wide"><button className="adm-btn" type="submit">Log it</button></div>
            </form>
          </section>
          <section className="adm-card" style={{ marginTop: 14 }}>
            <h2>History</h2>
            {l.activity.length ? (
              <ul className="adm-timeline">
                {[...l.activity].reverse().map((a) => (
                  <li key={a.id}>
                    <small className="adm-muted">{fmtTime(a.at)} · {a.channel} · {a.by.split("@")[0]}</small>{" "}
                    <form action={deleteActivityAction}>
                      <input type="hidden" name="id" value={l.id} />
                      <input type="hidden" name="activity" value={a.id} />
                      <button className="adm-link-btn" type="submit">remove</button>
                    </form>
                    {a.text && <p>{a.text}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="adm-empty">Nothing logged yet.</p>
            )}
          </section>
        </div>
        <aside className="adm-card">
          <h2>At a glance</h2>
          <ul className="adm-list">
            <li><span>Next follow-up</span><DueBadge due={dueState(l, today)} date={l.nextFollowUp} /></li>
            <li><span>Last contact</span><span>{l.lastContact ? `${fmt(l.lastContact)}${l.lastContactBy ? `, ${l.lastContactBy}` : ""}` : "Not yet"}</span></li>
            {l.products && <li><span>Interested in</span><span>{l.products}</span></li>}
            {l.gsmSize && <li><span>GSM or size</span><span>{l.gsmSize}</span></li>}
            {l.monthlyVolume && <li><span>Monthly volume</span><span>{l.monthlyVolume}</span></li>}
            {l.value && <li><span>Expected value</span><span>Rs {l.value}</span></li>}
            {l.mobile && <li><span>Mobile</span><span>{l.mobile}</span></li>}
            {l.email && <li><span>Email</span><span style={{ wordBreak: "break-all" }}>{l.email}</span></li>}
            {l.source && <li><span>Source</span><span>{l.source}</span></li>}
          </ul>
          {l.notes && <><h2 style={{ marginTop: 14 }}>Notes</h2><div className="adm-pre">{l.notes}</div></>}
          {l.whatsappDraft && <><h2 style={{ marginTop: 14 }}>WhatsApp draft</h2><div className="adm-pre">{l.whatsappDraft}</div></>}
          {l.emailDraft && <><h2 style={{ marginTop: 14 }}>Email draft</h2><div className="adm-pre">{l.emailDraft}</div></>}
        </aside>
      </div>

      <details className="adm-card" style={{ marginTop: 14 }} open={!!sp.edit}>
        <summary>Edit all details</summary>
        <div style={{ marginTop: 14 }}><LeadForm lead={l} action={saveLeadAction} submit="Save changes" /></div>
      </details>

      <details className="adm-card" style={{ marginTop: 14 }} open={!!sp.confirm}>
        <summary>Delete this lead</summary>
        <form action={deleteLeadAction} className="adm-acts">
          <input type="hidden" name="id" value={l.id} />
          <label className="adm-muted">Type delete to confirm <input name="confirm" autoComplete="off" /></label>
          <button className="adm-btn danger" type="submit">Delete for good</button>
        </form>
      </details>
      <p className="adm-muted" style={{ marginTop: 14 }}>Added {fmtTime(l.createdAt)}, last changed {fmtTime(l.updatedAt)}.</p>
    </>
  );
}
