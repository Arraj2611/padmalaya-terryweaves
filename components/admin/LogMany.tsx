"use client";
// One message, logged on every ticked lead: for a WhatsApp broadcast or a round of emails. It records; it sends nothing.
import { useActionState, useState } from "react";
import Link from "next/link";
import { CHANNELS, STAGES } from "@/lib/admin/leads-model";
import { logManyAction, type ManyState } from "@/app/admin/actions";
import { HotBadge, StageBadge } from "./ui";

type Row = { id: string; name: string; sub: string; stage: string; hot: boolean; supplier: boolean; no: Record<string, string> };
const leads = (n: number) => `${n} lead${n === 1 ? "" : "s"}`;

export default function LogMany({ leads: rows, next }: { leads: Row[]; next: string }) {
  const [state, action, pending] = useActionState<ManyState, FormData>(logManyAction, {});
  const [channel, setChannel] = useState("WhatsApp");
  const [off, setOff] = useState(() => new Set(rows.filter((r) => r.supplier).map((r) => r.id)));
  const can = rows.filter((r) => !r.no[channel]), on = can.filter((r) => !off.has(r.id));
  const toggle = (id: string) => setOff((s) => {
    const n = new Set(s);
    if (!n.delete(id)) n.add(id);
    return n;
  });

  if (state.done) {
    const d = state.done, left = [d.already && `${d.already} already had it today`, d.unreachable && `${d.unreachable} couldn't be reached that way`].filter(Boolean).join(", ");
    return (
      <div className="panel" role="status">
        <p className="adm-ok">Logged on {leads(d.logged)}.{left ? ` Left out: ${left}.` : ""}</p>
        {state.error && <p className="adm-err">{state.error}</p>}
        <div className="adm-acts">
          <Link className="btn" href="/admin">Go to the dashboard</Link>
          {d.logged > 0 && (
            <form action={action}>
              <input type="hidden" name="undo" value={d.batch} />
              <button className="btn quiet" type="submit" disabled={pending}>{pending ? "Undoing…" : "Undo this"}</button>
            </form>
          )}
        </div>
      </div>
    );
  }
  if (state.undone !== undefined)
    return (
      <div className="panel" role="status">
        <p className="adm-ok">Undone on {leads(state.undone)}. Their stages and dates are back as they were.</p>
        <Link className="btn" href="/admin/leads">Back to the leads</Link>
      </div>
    );

  return (
    <form action={action}>
      {state.error && <p className="adm-err" role="alert">{state.error}</p>}
      <section className="panel">
        <div className="adm-form">
          <label>How
            <select name="channel" value={channel} onChange={(e) => setChannel(e.target.value)}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label>Next follow-up<input type="date" name="next" defaultValue={next} /></label>
          <label>Move stage to
            <select name="stage" defaultValue="">
              <option value="">{channel === "Note" ? "Keep as it is" : "New leads become Contacted"}</option>
              {STAGES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="wide">What you sent<textarea name="text" rows={2} required maxLength={2000} placeholder="Thank-you broadcast with the catalogue link" /></label>
        </div>
        <p className="hint">This only records the contact. It sends nothing.</p>
      </section>
      <section className="panel many">
        <div className="panel-h">
          <h2>{on.length} of {rows.length} ticked</h2>
          <span>
            <button type="button" className="adm-link-btn" onClick={() => setOff(new Set())}>Tick all</button>{" · "}
            <button type="button" className="adm-link-btn" onClick={() => setOff(new Set(rows.map((r) => r.id)))}>Untick all</button>
          </span>
        </div>
        <ul>
          {rows.map((r) => {
            const no = r.no[channel];
            return (
              <li key={r.id}>
                <label className={no ? "is-no" : undefined}>
                  <input type="checkbox" name="lead" value={r.id} checked={!no && !off.has(r.id)} disabled={!!no} onChange={() => toggle(r.id)} />
                  <span className="many-txt"><b>{r.name}</b><small>{r.sub}</small></span>
                  <span className="many-tags">{no ? <small>{no}</small> : <>{r.supplier && <span className="dchip quiet">Supplier</span>}<HotBadge l={{ hot: r.hot ? "Yes" : "" }} /><StageBadge stage={r.stage} /></>}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="many-go"><button className="btn" type="submit" disabled={pending || !on.length}>{pending ? "Saving…" : `Log for ${leads(on.length)}`}</button></div>
    </form>
  );
}
