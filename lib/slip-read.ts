// Reads the written list of a sample slip (what describeLine writes) back into designs, so it can be shown with pictures.
// The words stay the record: a line it can't place is still shown, only without a picture.
import { ITEMS, fullName, imgSrc, shadeByName, type Item, type Shade } from "./catalogue";
import { sharePath, thumbPath } from "./deeplink";

export type SlipRow = { name: string; colourLabel: string; colour: Shade[]; yarns: Shade[]; yarnLabel: string; sizes: string; qty: string; img: string; href: string };
export type ReadSlip = { before: string; rows: SlipRow[]; after: string };

const REST = /^(?:, (shade|colours) (.*?))?(?:, sizes? (.*?))?(?:, quantity (.*))?$/;
const shades = (s: string): Shade[] => [...s.matchAll(/(?:^|, | and )([^#,]*?) ?(#[0-9a-f]{6})\b/gi)].map((m) => [m[1].trim(), m[2].toUpperCase()]);

function row(line: string, names: [string, Item][]): SlipRow {
  const hit = names.find(([n]) => line === n || line.startsWith(`${n}, `));
  const name = hit ? hit[0] : line.split(/, (?:shade|colours|sizes?|quantity) /)[0];
  const it = hit?.[1], m = line.slice(name.length).match(REST);
  if (!m) return { name: line, colourLabel: "", colour: [], yarns: [], yarnLabel: "", sizes: "", qty: "", img: "", href: "" };
  const [, kind, colours = "", sizes = "", qty = ""] = m;
  const shown = colours.startsWith("as shown ");
  const [first, withYarns] = colours.replace(/^as shown /, "").split(" with ");
  const base = kind === "shade" || shown ? shades(first) : [];
  const yarns = base.length ? shades(withYarns ?? "") : shades(first);
  const picked = it && kind === "shade" ? shadeByName(it, base[0]?.[0] ?? null)?.[0] : undefined;
  return {
    name: it ? fullName(it) : name, colourLabel: shown ? "As shown" : "Colour", colour: base, yarns, yarnLabel: base.length ? "Stripes" : "Yarns", sizes, qty,
    // a design with a new photo from the admin has no drawn picture, so it shows that photo
    img: it ? (ITEMS[it.id]?.img === it.img ? thumbPath(it.id, picked) : imgSrc(it.img, 480)) : "",
    href: it ? sharePath(it.id, picked) : "",
  };
}

/** null when the text holds no slip. */
export function readSlip(text: string, items: Readonly<Record<string, Item>> = ITEMS): ReadSlip | null {
  const lines = text.split("\n"), at = lines.flatMap((l, i) => (/^\d+\. ./.test(l) ? [i] : []));
  if (!at.length) return null;
  const from = at[0], to = at[at.length - 1];
  if (to - from !== at.length - 1) return null; // something typed in between: leave it as written
  // longest first, so "Peacock Blue" is never taken for "Peacock"; the short name is how older slips were written
  const names = Object.values(items).flatMap((it): [string, Item][] => [[fullName(it), it], [it.name, it]]).sort((a, b) => b[0].length - a[0].length);
  const rows = lines.slice(from, to + 1).map((l) => row(l.replace(/^\d+\. /, "").trim(), names));
  if (!rows.some((r) => r.img || r.colour.length || r.yarns.length || r.sizes || r.qty)) return null; // just a numbered note
  return { before: lines.slice(0, from).join("\n").trim(), rows, after: lines.slice(to + 1).join("\n").trim() };
}
