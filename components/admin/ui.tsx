import type { Due } from "@/lib/admin/leads-model";

export function DueBadge({ due, date }: { due: Due; date: string }) {
  if (due === "none") return date ? <span className="adm-muted">{fmt(date)}</span> : <span className="adm-muted">None set</span>;
  const label = due === "overdue" ? `Overdue, ${fmt(date)}` : due === "today" ? "Today" : fmt(date);
  return <span className={`adm-badge ${due === "later" ? "" : due}`}>{label}</span>;
}

export function StageBadge({ stage }: { stage: string }) {
  const cls = stage === "Won" ? "won" : stage === "Lost" ? "lost" : "";
  return <span className={`adm-badge ${cls}`}>{stage || "New lead"}</span>;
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
  return msg ? <p className="adm-ok">{msg}</p> : null;
}
