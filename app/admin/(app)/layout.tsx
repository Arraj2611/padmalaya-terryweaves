import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { storeConfigured } from "@/lib/admin/store";
import Nav from "@/components/admin/Nav";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const local = !storeConfigured();
  return (
    <>
      <header className="adm-top">
        <Link href="/admin" className="adm-brand">Padmalaya</Link>
        <Nav />
        <Link href="/catalogue" target="_blank">View catalogue</Link>
        <form action={signOut}>
          <button type="submit" title={me.email}>Sign out</button>
        </form>
      </header>
      <main className="adm-main">
        {local && <p className="adm-flag">Running on this computer&apos;s disk store (no Blob token). Data saved here stays on this machine.</p>}
        {children}
      </main>
    </>
  );
}
