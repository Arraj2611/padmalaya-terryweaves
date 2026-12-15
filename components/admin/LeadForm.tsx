import SubmitButton from "./SubmitButton";
import { GRADES, SEGMENTS, STAGES, WHATSAPP_OK, type Lead } from "@/lib/admin/leads-model";

type F = keyof Lead;
const TEXT: [F, string, string?][] = [
  ["company", "Company"], ["contact", "Contact name"], ["role", "Role"], ["city", "City"],
  ["mobile", "Mobile", "+91 98400 12345"], ["email", "Email"], ["products", "Products of interest"],
  ["gsmSize", "GSM or size"], ["monthlyVolume", "Monthly volume (pieces)"], ["value", "Expected order value (Rs)"],
  ["lastContactBy", "Last contact by"], ["mailRound", "Mail round sent"], ["source", "Lead source", "Chennai fair, Dec 2026"],
  ["tags", "Tags", "comma separated"],
];
const SELECT: [F, string, readonly string[]][] = [
  ["segment", "Segment", SEGMENTS], ["grade", "Grade", GRADES], ["hot", "Hot lead (ticked card)", ["Yes"]], ["stage", "Stage", STAGES], ["whatsappOk", "OK to WhatsApp?", WHATSAPP_OK],
];
const AREA: [F, string][] = [
  ["flag", "Check before acting (shown highlighted)"], ["notes", "Notes"], ["whatsappDraft", "WhatsApp draft"], ["emailDraft", "Email draft (start with a Subject: line)"],
];

// the right keyboard on a phone
const KEYS: Partial<Record<F, React.InputHTMLAttributes<HTMLInputElement>>> = {
  mobile: { type: "tel", inputMode: "tel" }, email: { inputMode: "email", autoCapitalize: "none", autoCorrect: "off" },
  value: { inputMode: "numeric" }, company: { autoCapitalize: "words" }, contact: { autoCapitalize: "words" }, city: { autoCapitalize: "words" },
};

export default function LeadForm({ lead, action, submit }: { lead?: Lead; action: (fd: FormData) => Promise<void>; submit: string }) {
  const v = (k: F) => (lead ? String(lead[k] ?? "") : "");
  return (
    <form action={action} className="adm-form">
      {lead && <input type="hidden" name="id" value={lead.id} />}
      {TEXT.slice(0, 2).map(([k, label, ph]) => (
        <label key={k}>{label}<input name={k} {...KEYS[k]} autoComplete="off" defaultValue={v(k)} placeholder={ph} /></label>
      ))}
      {SELECT.map(([k, label, opts]) => (
        <label key={k}>{label}
          <select name={k} defaultValue={v(k) || (k === "stage" ? "New lead" : "")}>
            {k !== "stage" && <option value="">Not set</option>}
            {v(k) && !opts.includes(v(k)) && <option>{v(k)}</option>}
            {opts.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      ))}
      <label>Next follow-up<input type="date" name="nextFollowUp" defaultValue={v("nextFollowUp")} /></label>
      <label>Last contact<input type="date" name="lastContact" defaultValue={v("lastContact")} /></label>
      {TEXT.slice(2).map(([k, label, ph]) => (
        <label key={k}>{label}<input name={k} {...KEYS[k]} autoComplete="off" defaultValue={v(k)} placeholder={ph} /></label>
      ))}
      {AREA.map(([k, label]) => (
        <label key={k} className="wide">{label}<textarea name={k} defaultValue={v(k)} rows={k === "flag" ? 2 : 4} /></label>
      ))}
      <div className="wide"><SubmitButton className="adm-btn">{submit}</SubmitButton></div>
    </form>
  );
}
