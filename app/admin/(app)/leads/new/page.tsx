import Link from "next/link";
import LeadForm from "@/components/admin/LeadForm";
import { addLeadAction } from "../../../actions";

export default async function NewLead({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <p><Link href="/admin/leads">← Leads</Link></p>
      <h1>Add a lead</h1>
      {error && <p className="adm-err">Give it a company or a contact name.</p>}
      <div className="adm-card"><LeadForm action={addLeadAction} submit="Add lead" /></div>
    </>
  );
}
