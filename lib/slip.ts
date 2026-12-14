// The sample slip: a buyer's shortlist, kept in the browser and sent as one WhatsApp message or email.
import { ITEMS, type Item, type Product } from "./catalogue";

type Items = Readonly<Record<string, Item>>;
import { waLink } from "./site";

export type SlipLine = { id: string; shade: string; hex: string; sizes: string[]; qty: string };
export const SLIP_KEY = "padmalaya-slip-v1";
export const SLIP_MAX = 30;

const NOUN: Partial<Record<string, string>> = { terry: "terry towel", napkins: "napkin" };

export function describeLine(l: SlipLine, items: Items = ITEMS): string {
  const it = items[l.id];
  const noun = it ? NOUN[it.kind] : undefined;
  const parts = [noun ? `${it!.name} ${noun}` : it?.name ?? l.id];
  if (l.shade) parts.push(`shade ${l.shade}`);
  if (l.sizes.length) parts.push(`size${l.sizes.length > 1 ? "s" : ""} ${l.sizes.join(", ")}`);
  if (l.qty) parts.push(`quantity ${l.qty}`);
  return parts.join(", ");
}

export function slipText(lines: readonly SlipLine[], items: Items = ITEMS): string {
  const list = lines.map((l, i) => `${i + 1}. ${describeLine(l, items)}`).join("\n");
  return `Hello Padmalaya Terryweaves, I'd like a quote for these, from your online catalogue:\n\n${list}\n\nThank you.`;
}

export const waSlipLink = (lines: readonly SlipLine[], items: Items = ITEMS) => waLink(slipText(lines, items));

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Reads a saved slip; anything unreadable or unknown is dropped, never thrown. */
export function parseSlip(raw: string | null, items: Items = ITEMS): SlipLine[] {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const out: SlipLine[] = [];
  for (const d of data) {
    if (out.length >= SLIP_MAX) break;
    if (!d || typeof d !== "object") continue;
    const o = d as Record<string, unknown>;
    const id = str(o.id, 60);
    if (!items[id]) continue;
    const hex = str(o.hex, 7);
    out.push({
      id,
      shade: str(o.shade, 40),
      hex: /^#[0-9a-f]{6}$/i.test(hex) ? hex : "",
      sizes: Array.isArray(o.sizes) ? o.sizes.filter((s): s is string => typeof s === "string").map((s) => s.slice(0, 20)).slice(0, 8) : [],
      qty: str(o.qty, 12),
    });
  }
  return out;
}

/** The order form's product for a slip: the shared product, or "More than one". */
export function enquiryProduct(lines: readonly SlipLine[], items: Items = ITEMS): Product {
  const set = new Set(lines.map((l) => items[l.id]?.product).filter(Boolean));
  return set.size === 1 ? [...set][0]! : "More than one";
}
