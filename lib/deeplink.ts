// Shareable links to one design in one shade: /catalogue?d=peacock&s=crimson
import { ITEMS, shadeByName, type Item } from "./catalogue";

/** "Royal Blue" as it appears in a short link: "royal-blue". */
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const shadeBySlug = (it: Item, s: string | undefined) => (s ? it.shades?.find(([n]) => slug(n) === s) : undefined);
/** Short link to a design, /d/peacock/crimson. It carries a picture card in that shade, then opens the design sheet. */
export const sharePath = (id: string, shadeName?: string | null) => `/d/${encodeURIComponent(id)}${shadeName ? `/${slug(shadeName)}` : ""}`;
export const cardPath = (id: string, shadeName?: string | null) => `/share/${id}${shadeName ? `--${slug(shadeName)}` : ""}.jpg`;

/** The square picture of a design in a shade, for emails. */
export const thumbPath = (id: string, shadeName?: string | null) => cardPath(id, shadeName).replace("/share/", "/share/t/");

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
