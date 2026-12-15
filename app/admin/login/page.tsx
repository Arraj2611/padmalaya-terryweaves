import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/auth";
import AuthShell from "@/components/admin/AuthShell";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  if (await getAdmin()) redirect("/admin");
  const { expired } = await searchParams;
  return (
    <AuthShell>
      {expired && <p className="auth-alert">That link has expired or was replaced by a newer one. Ask for a new one below.</p>}
      <LoginForm />
    </AuthShell>
  );
}
