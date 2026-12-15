"use client";
import { useActionState } from "react";
import Link from "next/link";
import { importAction, type ImportState } from "../../../actions";

export default function ImportForm() {
  const [state, action, pending] = useActionState<ImportState, FormData>(importAction, {});
  return (
    <>
      {state.error && <p className="adm-err">{state.error}</p>}
      {state.done && (
        <p className="adm-ok">
          Added {state.done.added}, filled in {state.done.updated} that were already here, skipped {state.done.skipped}.{" "}
          <Link href="/admin/leads">See the leads</Link>
          {state.unknown?.length ? <><br />Columns I didn&apos;t recognise and left out: {state.unknown.join(", ")}.</> : null}
        </p>
      )}
      <form action={action} className="adm-form">
        <label className="wide">CSV file<input type="file" name="file" accept=".csv,text/csv" required /></label>
        <label className="wide">Where these leads came from<input name="source" placeholder="Chennai fair, Dec 2026" /></label>
        <div className="wide"><button className="adm-btn" type="submit" disabled={pending}>{pending ? "Importing…" : "Import"}</button></div>
      </form>
    </>
  );
}
