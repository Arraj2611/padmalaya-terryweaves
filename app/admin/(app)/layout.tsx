import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { storeConfigured } from "@/lib/admin/store";
import LotusMark from "@/components/LotusMark";
import { SideNav, TabBar } from "@/components/admin/Nav";
import AskTwice from "@/components/admin/AskTwice";
import { Trail } from "@/components/admin/Trail";
import { IExternal, IOut } from "@/components/admin/icons";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireAdmin();
  const local = !storeConfigured();
  const who = me.email.split("@")[0];
  return (
    <div className="shell">
      <aside className="side">
        <div className="side-damask" aria-hidden="true" />
        <Link href="/admin" className="side-brand">
          <LotusMark className="side-lotus" />
          <span><b>PADMALAYA</b><small>Mill office</small></span>
        </Link>
        <SideNav />
        <div className="side-foot">
          <Link href="/catalogue" target="_blank" className="side-link"><IExternal size={18} /> <span>View the catalogue</span></Link>
          <div className="side-me">
            <span className="side-me-dot">{who[0]?.toUpperCase()}</span>
            <span className="side-me-name">{who}</span>
            <form action={signOut}><AskTwice ask="Sign out?" busy="…" label={`Sign out ${me.email}`}><IOut size={18} /></AskTwice></form>
          </div>
        </div>
      </aside>
      <header className="mtop">
        <Link href="/admin" className="mtop-brand"><LotusMark className="mtop-lotus" /><span>Padmalaya</span></Link>
        <form action={signOut}><AskTwice className="mtop-out" ask="Sign out?" busy="…" label={`Sign out ${me.email}`}><IOut size={20} /></AskTwice></form>
      </header>
      <main className="adm-main">
        {local && <p className="adm-flag">Running on this computer&apos;s disk store (no Blob token). Data saved here stays on this machine.</p>}
        {children}
      </main>
      <TabBar />
      <Trail />
    </div>
  );
}
