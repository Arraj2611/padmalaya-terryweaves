import { isHot, type Due, type Lead } from "@/lib/admin/leads-model";
import { IFlame } from "./icons";

export function DueBadge({ due, date }: { due: Due; date: string }) {
  if (due === "none") return date ? <span className="dchip">{fmt(date)}</span> : <span className="dchip quiet">No date</span>;
  const label = due === "overdue" ? `Overdue · ${fmt(date)}` : due === "today" ? "Today" : fmt(date);
  return <span className={`dchip ${due}`}>{label}</span>;
}

/** Shown when the visiting card had a hand-drawn tick. */
export function HotBadge({ l }: { l: Pick<Lead, "hot"> }) {
  return isHot(l) ? <span className="hotpill" title="Ticked on the visiting card"><IFlame size={13} />Hot</span> : null;
}

const STAGE_CLS: Record<string, string> = {
  "New lead": "s-new", Contacted: "s-contacted", "Requirement captured": "s-req", "Sample sent": "s-sample",
  "Quotation sent": "s-quote", Negotiation: "s-neg", Won: "s-won", Lost: "s-lost",
};
export function StageBadge({ stage }: { stage: string }) {
  const s = stage || "New lead";
  return <span className={`stg ${STAGE_CLS[s] || ""}`}><i />{s}</span>;
}

/** 2026-12-14 → 14 Dec; adds the year when it isn't this year's. */
export function fmt(iso: string) {
  if (!iso) return "";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (isNaN(+d)) return iso;
  const sameYear = d.getUTCFullYear() === new Date().getUTCFullYear();
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "UTC" });
}

export function fmtTime(iso: string) {
  const d = new Date(iso);
  if (isNaN(+d)) return iso;
  return d.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

export function Notice({ sp }: { sp: Record<string, string | undefined> }) {
  const msg =
    sp.saved ? "Saved." : sp.logged ? "Logged." : sp.deleted ? "Deleted." : sp.reset ? "Put back to the original." : sp.gone ? "That record no longer exists." : null;
  return msg ? <p className="adm-ok" role="status">{msg}</p> : null;
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="phead">
      <div>
        <h1>{title}</h1>
        {sub && <p className="phead-sub">{sub}</p>}
      </div>
      {children && <div className="phead-acts">{children}</div>}
    </div>
  );
}
