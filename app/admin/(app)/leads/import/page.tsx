import Link from "next/link";
import { FIELDS } from "@/lib/admin/leads-model";
import ImportForm from "./ImportForm";

export default function Import() {
  return (
    <>
      <p><Link href="/admin/leads">← Leads</Link></p>
      <h1>Import leads</h1>
      <p className="adm-sub">
        Save the sheet as CSV (File, Save as, CSV UTF-8) and upload it here. The first row must be the headings. A row that matches a lead
        already here, by mobile, email or company, only fills in the blanks; nothing you have typed is overwritten.
      </p>
      <div className="adm-card"><ImportForm /></div>
      <details className="adm-card" style={{ marginTop: 14 }}>
        <summary>Headings it understands</summary>
        <p className="adm-muted" style={{ marginTop: 10 }}>{FIELDS.map(([, h]) => h).join(" · ")}</p>
        <p className="adm-muted">The fair tracker&apos;s own headings (&quot;Mobile (+91)&quot;, &quot;Fair notes&quot; and the rest) work as they are.</p>
      </details>
    </>
  );
}
