// Shareable links to one design in one shade: /catalogue?d=peacock&s=crimson
import { ITEMS, shadeByName, type Item } from "./catalogue";

export type DeepLink = { id: string; shade: string | null };

export function parseDeepLink(search: string, items: Readonly<Record<string, Item>> = ITEMS): DeepLink | null {
  const q = new URLSearchParams(search);
  const it = items[q.get("d") ?? ""];
  if (!it) return null;
  return { id: it.id, shade: shadeByName(it, q.get("s"))?.[0] ?? null };
}

export function deepLinkSearch(id: string | null, shadeName?: string | null): string {
  if (!id) return "";
  return `?d=${encodeURIComponent(id)}${shadeName ? `&s=${encodeURIComponent(shadeName.toLowerCase())}` : ""}`;
}
