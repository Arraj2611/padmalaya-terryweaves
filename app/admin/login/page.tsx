import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { expired } = await searchParams;
  return (
    <main className="adm-card adm-login">
      <h1>Padmalaya admin</h1>
      <p className="adm-sub">Leads, follow-ups and the website&apos;s products. No password: we email you a link.</p>
      {expired && <p className="adm-err">That link has expired or was already replaced. Ask for a new one.</p>}
      <LoginForm />
    </main>
  );
}
