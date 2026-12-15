// The sample slip: a buyer's shortlist, kept in the browser and sent as one WhatsApp message or email.
import { ITEMS, fullName, shadeByName, type Item, type Product, type Shade } from "./catalogue";
import { sharePath } from "./deeplink";
import { SITE, waLink } from "./site";

type Items = Readonly<Record<string, Item>>;

export type SlipLine = { id: string; shade: string; hex: string; sizes: string[]; qty: string; /** A small picture in the chosen shade. */ thumb?: string };
export const SLIP_KEY = "padmalaya-slip-v1";
export const SLIP_MAX = 30;


const named = ([name, hex]: Shade) => `${name} ${hex}`;

/** The colours a buyer picked, with the hex of each, so nobody has to guess what "Crimson" meant. */
export function colourText(l: Pick<SlipLine, "id" | "shade" | "hex">, items: Items = ITEMS): string {
  const it = items[l.id];
  if (!it) return l.shade && l.hex ? `shade ${l.shade} ${l.hex}` : "";
  const picked = shadeByName(it, l.shade || null);
  const out: string[] = [];
  if (picked) out.push(`shade ${named(picked)}`);
  else if (l.hex) out.push(`shade ${l.shade} ${l.hex}`);
  else if (it.shades && it.real) out.push(it.realName ? `shade ${it.realName} ${it.real[0]}` : `colours as shown ${it.real[0]} and ${it.real[1]}`);
  if (it.yarns?.length) out.push(`${out.length ? "with" : "colours"} ${it.yarns.map(named).join(", ")}`);
  return out.join(" ");
}

export function describeLine(l: SlipLine, items: Items = ITEMS): string {
  const it = items[l.id];
  const parts = [it ? fullName(it) : l.id];
  const colours = colourText(l, items);
  if (colours) parts.push(colours);
  if (l.sizes.length) parts.push(`size${l.sizes.length > 1 ? "s" : ""} ${l.sizes.join(", ")}`);
  if (l.qty) parts.push(`quantity ${l.qty}`);
  return parts.join(", ");
}

export function slipText(lines: readonly SlipLine[], items: Items = ITEMS): string {
  const list = lines.map((l, i) => `${i + 1}. ${describeLine(l, items)}`).join("\n");
  return `Hello Padmalaya Terryweaves, I'd like a quote for these, from your online catalogue:\n\n${list}\n\nThank you.`;
}

const LINKS_MAX = 8; // a longer slip leaves the links out, so the message stays readable

/** One design as WhatsApp shows it: the name in bold, a line for each choice, and a link that brings a picture of it. */
function waBlock(l: SlipLine, items: Items, n: number, link: boolean): string {
  const it = items[l.id], picked = it && shadeByName(it, l.shade || null);
  const out = [`${n ? `${n}. ` : ""}*${it ? fullName(it) : l.id}*`];
  if (picked) out.push(`Colour: ${named(picked)}`);
  else if (it?.shades && it.real) out.push(it.realName ? `Colour: ${it.realName} ${it.real[0]}` : `Colours: as shown, ${it.real[0]} and ${it.real[1]}`);
  if (it?.yarns?.length) out.push(`${it.shades ? "Stripes" : "Yarns"}: ${it.yarns.map(named).join(", ")}`);
  if (l.sizes.length) out.push(`Size: ${l.sizes.join(", ")}`);
  if (l.qty) out.push(`Quantity: ${l.qty}`);
  if (link && it) out.push(`${SITE.url}${sharePath(it.id, picked?.[0])}`);
  return out.join("\n");
}

/** A buyer's slip number, PT-7K3QX: in the WhatsApp message and on the lead, so the two can be matched. */
export const REF_RE = /^PT-[2-9A-HJKMNP-Z]{5}$/;
export const REF_KEY = "padmalaya-slip-ref";
export function newRef(): string {
  const set = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L: it gets read off a phone
  return `PT-${[...crypto.getRandomValues(new Uint32Array(5))].map((n) => set[n % set.length]).join("")}`;
}

/** The WhatsApp message for one design or a whole slip. */
export function waText(lines: readonly SlipLine[], items: Items = ITEMS, ref = ""): string {
  const many = lines.length > 1;
  const list = lines.map((l, i) => waBlock(l, items, many ? i + 1 : 0, lines.length <= LINKS_MAX)).join("\n\n");
  return `Hello Padmalaya Terryweaves, please send me a quote for ${many ? `these ${lines.length} designs` : "this design"}:\n\n${list}${ref ? `\n\nSlip no. ${ref}` : ""}`;
}

export const waSlipLink = (lines: readonly SlipLine[], items: Items = ITEMS, ref = "") => waLink(waText(lines, items, ref));

const THUMB = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/;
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
      ...(typeof o.thumb === "string" && o.thumb.length < 16000 && THUMB.test(o.thumb) ? { thumb: o.thumb } : {}),
    });
  }
  return out;
}

/** The order form's product for a slip: the shared product, or "More than one". */
export function enquiryProduct(lines: readonly SlipLine[], items: Items = ITEMS): Product {
  const set = new Set(lines.map((l) => items[l.id]?.product).filter(Boolean));
  return set.size === 1 ? [...set][0]! : "More than one";
}
