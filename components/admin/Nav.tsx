"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/admin", "Dashboard"],
  ["/admin/leads", "Leads"],
  ["/admin/products", "Products"],
] as const;

export default function Nav() {
  const path = usePathname();
  return (
    <>
      {LINKS.map(([href, label]) => {
        const on = href === "/admin" ? path === "/admin" : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </>
  );
}
