"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LinkBusy from "./LinkBusy";
import { IBox, IHome, ILeads, IPlus } from "./icons";

const LINKS = [
  { href: "/admin", label: "Dashboard", short: "Home", Icon: IHome },
  { href: "/admin/leads", label: "Leads", short: "Leads", Icon: ILeads },
  { href: "/admin/products", label: "Products", short: "Products", Icon: IBox },
] as const;

const isOn = (path: string, href: string) =>
  href === "/admin" ? path === "/admin" : href === "/admin/leads" ? path.startsWith(href) && path !== "/admin/leads/new" : path.startsWith(href);

/** Sidebar links on a laptop. */
export function SideNav() {
  const path = usePathname();
  return (
    <nav className="side-nav" aria-label="Admin">
      {LINKS.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={isOn(path, href) ? "page" : undefined}>
          <Icon /> <span>{label}</span><LinkBusy />
        </Link>
      ))}
      <Link href="/admin/leads/new" className="side-add" aria-current={path === "/admin/leads/new" ? "page" : undefined}>
        <IPlus /> <span>Add a lead</span>
      </Link>
    </nav>
  );
}

/** Tab bar along the bottom on a phone. */
export function TabBar() {
  const path = usePathname();
  const [home, leads, products] = LINKS;
  const tab = ({ href, short, Icon }: (typeof LINKS)[number]) => (
    <Link key={href} href={href} aria-current={isOn(path, href) ? "page" : undefined}>
      <Icon size={22} />
      <span>{short}</span><LinkBusy />
    </Link>
  );
  return (
    <nav className="tabbar" aria-label="Admin">
      {tab(home)}
      {tab(leads)}
      <Link href="/admin/leads/new" className="tab-add" aria-label="Add a lead">
        <span><IPlus size={24} /></span>
      </Link>
      {tab(products)}
      <Link href="/catalogue" target="_blank">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z" /><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5" /></svg>
        <span>Site</span>
      </Link>
    </nav>
  );
}
