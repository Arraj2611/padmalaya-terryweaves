import SlipCard from "@/components/admin/SlipCard";
import { notFound } from "next/navigation";
import { getLead } from "@/lib/admin/leads";
import { slipItems } from "@/lib/admin/catalogue-admin";
import { CHANNELS, STAGES, dueState, isUnconfirmed, todayIST, waTo } from "@/lib/admin/leads-model";
import LeadForm from "@/components/admin/LeadForm";
import { DueBadge, HotBadge, Notice, StageBadge, fmt, fmtTime } from "@/components/admin/ui";
import AskTwice from "@/components/admin/AskTwice";
import { BackToLeads } from "@/components/admin/Trail";
import SubmitButton from "@/components/admin/SubmitButton";
import Avatar from "@/components/admin/Avatar";
import { CHANNEL_ICON, IAlert, IBack, IMail, INote, IPhone, IWhatsApp } from "@/components/admin/icons";
import { attachSlipAction, deleteActivityAction, deleteLeadAction, logActivityAction, saveLeadAction, slipAction } from "../../../actions";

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
  const [l, items] = await Promise.all([getLead(id), slipItems()]);
  if (!l) notFound();
  const today = todayIST();
  const canWa = l.whatsappOk !== "No";
  const wa = canWa ? waTo(l.mobile) : null;
  const waDraft = canWa && l.whatsappDraft ? waTo(l.mobile, l.whatsappDraft) : null;
  const mail = l.emailDraft ? splitEmail(l.emailDraft) : null;
  const mailto = l.email
    ? `mailto:${encodeURIComponent(l.email)}${mail ? `?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}` : ""}`
    : null;
  const slipSaid: Record<string, [boolean, string]> = {
    attached: [true, "Slip attached. You'll find it in the history below."],
    already: [true, "That slip is already on this lead."],
    elsewhere: [false, `That slip is already on another lead${sp.other ? `: ${sp.other}` : ""}.`],
    missing: [false, "No slip has that number. Check it against the last line of their WhatsApp message."],
    nocode: [false, "Enter the slip number, like PT-7K3QX, or paste their whole message."],
  };
  const said = sp.slip ? slipSaid[sp.slip] : undefined;
  const plus3 = new Date(Date.parse(today) + 3 * 864e5).toISOString().slice(0, 10);

  const name = l.company || l.contact || "(no name)";
  return (
    <>
      <BackToLeads><IBack size={18} /> Leads</BackToLeads>
      <section className="lhero">
        <Avatar name={name} size={60} />
        <div className="lhero-txt">
          <h1>{name}</h1>
          <p>{[l.company ? l.contact : "", l.role, l.city].filter(Boolean).join(" · ")}</p>
          <div className="lhero-tags">
            <HotBadge l={l} />
            <StageBadge stage={l.stage} />
            <DueBadge due={dueState(l, today)} date={l.nextFollowUp} />
            {l.grade && <span className={`gpill g-${l.grade}`}>Grade {l.grade}</span>}
            {l.segment && <span className="dchip quiet">{l.segment}</span>}
          </div>
        </div>
      </section>
      <Notice sp={sp} />
      {said && <p className={said[0] ? "adm-ok" : "adm-err"} role="status">{said[1]}</p>}
      {l.flag && <p className="adm-flag"><IAlert size={18} /> <span><b>Check before acting:</b> {l.flag}</span></p>}
      {isUnconfirmed(l) && (
        <section className="panel" style={{ marginBottom: 14 }}>
          <div className="panel-h"><h2>Did this slip arrive on WhatsApp?</h2></div>
          <form action={slipAction} className="adm-form">
            <input type="hidden" name="id" value={l.id} />
            <label>Name<input name="name" defaultValue={l.contact} autoComplete="off" /></label>
            <label>Their WhatsApp number<input name="phone" type="tel" inputMode="tel" defaultValue={l.mobile} autoComplete="off" /></label>
            <div className="wide adm-acts">
              <SubmitButton className="btn" name="answer" value="yes">Yes, it arrived</SubmitButton>
              <SubmitButton className="btn quiet" name="answer" value="no">It never came</SubmitButton>
            </div>
          </form>
          <p className="hint">If that number is already a lead, the slip moves onto it.</p>
        </section>
      )}
      {l.whatsappOk === "No" && <p className="adm-flag"><IAlert size={18} /> <span>This contact said no to WhatsApp.</span></p>}

      <div className="acts3">
        {wa ? (
          <a className="act wa" href={waDraft || wa} target="_blank" rel="noopener noreferrer">
            <IWhatsApp size={24} /><b>WhatsApp</b><small>{waDraft ? "Draft filled in" : "Open chat"}</small>
          </a>
        ) : <span className="act off"><IWhatsApp size={24} /><b>WhatsApp</b><small>{canWa ? "No number" : "Said no"}</small></span>}
        {l.mobile ? (
          <a className="act call" href={`tel:${l.mobile.replace(/[^\d+]/g, "")}`}><IPhone size={24} /><b>Call</b><small>{l.mobile}</small></a>
        ) : <span className="act off"><IPhone size={24} /><b>Call</b><small>No number</small></span>}
        {mailto ? (
          <a className="act mail" href={mailto}><IMail size={24} /><b>Email</b><small>{mail ? "Draft filled in" : "New mail"}</small></a>
        ) : <span className="act off"><IMail size={24} /><b>Email</b><small>No address</small></span>}
      </div>
      {waDraft && wa && <p className="hint">Want an empty chat instead? <a href={wa} target="_blank" rel="noopener noreferrer">Open WhatsApp without the draft</a>. Nothing sends until you press send there.</p>}

      <div className="adm-two">
        <div>
          <section className="panel" id="activity">
            <div className="panel-h"><h2>Log a contact</h2></div>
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
              <div className="wide"><SubmitButton className="btn">Log it</SubmitButton></div>
            </form>
          </section>
          {!isUnconfirmed(l) && (
            <section className="panel" style={{ marginTop: 14 }}>
              <div className="panel-h"><h2>Attach a WhatsApp slip</h2></div>
              <form action={attachSlipAction} className="slip-form">
                <input type="hidden" name="id" value={l.id} />
                <input name="code" required aria-label="Slip number" placeholder="PT-7K3QX, or paste their message" autoComplete="off" autoCapitalize="characters" />
                <SubmitButton className="btn" busy="Attaching…">Attach</SubmitButton>
              </form>
            </section>
          )}
          <section className="panel" style={{ marginTop: 14 }}>
            <div className="panel-h"><h2>History</h2></div>
            {l.activity.length ? (
              <ul className="feed">
                {[...l.activity].reverse().map((a) => {
                  const Ic = CHANNEL_ICON[a.channel] || INote;
                  return (
                    <li key={a.id}>
                      <span className={`feed-ic c-${a.channel.replace(/\s/g, "")}`}><Ic size={16} /></span>
                      <span className="feed-txt">
                        <b>{a.channel} <small>· {a.by.split("@")[0]}</small></b>
                        {a.text && <SlipCard text={a.text} items={items} />}
                      </span>
                      <span className="feed-side">
                        <time>{fmtTime(a.at)}</time>
                        <form action={deleteActivityAction}>
                          <input type="hidden" name="id" value={l.id} />
                          <input type="hidden" name="activity" value={a.id} />
                          <AskTwice className="adm-link-btn" ask="Remove it?" busy="Removing…">Remove</AskTwice>
                        </form>
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="empty">Nothing logged yet.</p>
            )}
          </section>
        </div>
        <aside className="panel">
          <div className="panel-h"><h2>At a glance</h2></div>
          <dl className="facts">
            <div><dt>Last contact</dt><dd>{l.lastContact ? `${fmt(l.lastContact)}${l.lastContactBy ? `, ${l.lastContactBy}` : ""}` : "Not yet"}</dd></div>
            {l.products && <div><dt>Interested in</dt><dd>{l.products}</dd></div>}
            {l.gsmSize && <div><dt>GSM or size</dt><dd>{l.gsmSize}</dd></div>}
            {l.monthlyVolume && <div><dt>Monthly volume</dt><dd>{l.monthlyVolume}</dd></div>}
            {l.value && <div><dt>Expected value</dt><dd>Rs {l.value}</dd></div>}
            {l.mobile && <div><dt>Mobile</dt><dd>{l.mobile}</dd></div>}
            {l.email && <div><dt>Email</dt><dd className="brk">{l.email}</dd></div>}
            {l.source && <div><dt>Source</dt><dd>{l.source}</dd></div>}
          </dl>
          {l.notes && <><h3 className="sub-h">Notes</h3><div className="adm-pre">{l.notes}</div></>}
          {l.whatsappDraft && <><h3 className="sub-h">WhatsApp draft</h3><div className="adm-pre">{l.whatsappDraft}</div></>}
          {l.emailDraft && <><h3 className="sub-h">Email draft</h3><div className="adm-pre">{l.emailDraft}</div></>}
        </aside>
      </div>

      <details className="panel fold" style={{ marginTop: 14 }} open={!!sp.edit}>
        <summary>Edit all details</summary>
        <div style={{ marginTop: 14 }}><LeadForm lead={l} action={saveLeadAction} submit="Save changes" /></div>
      </details>

      <details className="panel fold" style={{ marginTop: 14 }} open={!!sp.confirm}>
        <summary>Delete this lead</summary>
        <form action={deleteLeadAction} className="adm-acts">
          <input type="hidden" name="id" value={l.id} />
          <label className="muted">Type delete to confirm <input name="confirm" autoComplete="off" /></label>
          <SubmitButton className="btn danger">Delete for good</SubmitButton>
        </form>
      </details>
      <p className="hint" style={{ marginTop: 14 }}>Added {fmtTime(l.createdAt)}, last changed {fmtTime(l.updatedAt)}.</p>
    </>
  );
}
