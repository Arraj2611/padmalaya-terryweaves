"use client";
// Keeps your place in the leads list: "Leads" on a lead goes back to the same search, filter and scroll position.
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";

const LIST = "/admin/leads";
let path = "", before = ""; // this page and the one before it, in this tab
let place: { url: string; y: number } | null = null;
let returning = false;

/** In the admin layout: notes where you came from. */
export function Trail() {
  const now = usePathname();
  useEffect(() => {
    if (now !== path) {
      before = path;
      path = now;
    }
  }, [now]);
  useEffect(() => {
    const pop = () => {
      returning = location.pathname === LIST;
    };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, []);
  return null;
}

/** On the leads list: remembers it, and puts you back where you were when you return. */
export function ListPlace() {
  const query = useSearchParams().toString();
  useEffect(() => {
    const url = location.pathname + location.search, y = place?.y ?? 0;
    if (returning && place?.url === url) requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" }));
    else place = { url, y: scrollY };
    returning = false;
    const note = () => {
      if (location.pathname + location.search === url) place = { url, y: scrollY };
    };
    let t = 0;
    const raf = requestAnimationFrame(() => (t = requestAnimationFrame(() => addEventListener("scroll", note, { passive: true }))));
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(t);
      removeEventListener("scroll", note);
    };
  }, [query]);
  return null;
}

export function BackToLeads({ children }: { children: ReactNode }) {
  const router = useRouter();
  return (
    <Link href={LIST} className="backlink" onClick={(e) => {
      if (e.metaKey || e.ctrlKey || !place) return;
      e.preventDefault();
      returning = true;
      if (before === LIST) router.back();
      else router.push(place.url, { scroll: false });
    }}>{children}</Link>
  );
}
