// Changes made in the admin's product manager, laid over the catalogue in lib/catalogue.ts.
// The built-in catalogue stays the source of truth for anything not changed, so the site never depends on the store.
import { CHAPTERS, NAPKIN_SIZES, TERRY_SIZES, type Chapter, type Item, type Kind, type Product } from "./catalogue";

export type Photo = { base: string; w: number; h: number };
export type ItemPatch = {
  name?: string; pile?: string; desc?: string; note?: string; sizesText?: string; alt?: string;
  hidden?: boolean; order?: number; photo?: Photo; product?: Product;
};
export type AddedItem = ItemPatch & { id: string; kind: Kind; name: string; pile: string; desc: string; photo: Photo; addedAt: string };
export type ChapterPatch = { lead?: string };
export type Overrides = {
  v: 1;
  items: Record<string, ItemPatch>;
  added: AddedItem[];
  chapters: Partial<Record<Kind, ChapterPatch>>;
  updatedAt?: string;
};
export const EMPTY_OVERRIDES: Overrides = { v: 1, items: {}, added: [], chapters: {} };

/** The chaddar chapters can't gain designs: their reveals are drawn for our own cut-outs. Their styles can be hidden and reordered. */
export const FIXED_KINDS: readonly Kind[] = ["jacquard", "patta"];
/** The group picture that opens a chaddar chapter (its id is the chapter's) always stays, and stays first. */
export const isGroup = (it: { id: string; kind: Kind }) => it.id === it.kind && FIXED_KINDS.includes(it.kind);
export const DEFAULT_PRODUCT: Record<Kind, Product> = {
  terry: "Terry towels", napkins: "Napkins", bouquets: "Napkin bouquets", bath: "More than one",
  jacquard: "Jacquard chaddars", patta: "Patta chaddars",
};

const PHOTO_RE = /^\/media\/catalogue\/[a-z0-9-]{8,40}\/img$/;
export const validPhoto = (p: unknown): p is Photo =>
  !!p && typeof p === "object" && PHOTO_RE.test((p as Photo).base) &&
  Number.isFinite((p as Photo).w) && Number.isFinite((p as Photo).h) && (p as Photo).w > 0 && (p as Photo).h > 0;

function patched(it: Item, p: ItemPatch | undefined): Item {
  if (!p) return it;
  const out: Item = { ...it };
  for (const k of ["name", "pile", "desc", "note", "sizesText", "alt", "product"] as const) {
    const v = p[k];
    if (typeof v === "string" && (v.trim() || k === "note")) (out as Record<string, unknown>)[k] = v.trim() || undefined;
  }
  if (p.photo && validPhoto(p.photo)) {
    // A new photo no longer lines up with the shade-preview map drawn for the old render, so the live re-dye is
    // switched off for this design; the shade swatches and sizes stay.
    out.img = p.photo.base;
    out.w = Math.round(p.photo.w);
    out.h = Math.round(p.photo.h);
    delete out.map;
    delete out.L;
    delete out.yarn;
    delete out.yarns;
    delete out.real; // measured from the old picture
    if (!p.alt) out.alt = `${out.name}: ${out.desc}`.slice(0, 240);
  }
  return out;
}

function addedItem(a: AddedItem): Item {
  return patched(
    {
      id: a.id, kind: a.kind, name: a.name, pile: a.pile, desc: a.desc, note: a.note || undefined,
      img: a.photo.base, w: a.photo.w, h: a.photo.h, alt: a.alt || `${a.name}: ${a.desc}`.slice(0, 240),
      sizes: a.kind === "terry" ? TERRY_SIZES : a.kind === "napkins" ? NAPKIN_SIZES : undefined,
      sizesText: a.sizesText || (a.kind === "terry" || a.kind === "napkins" ? undefined : "Sizes to order"),
      product: a.product ?? DEFAULT_PRODUCT[a.kind],
    },
    a,
  );
}

/** The catalogue as the site should show it. Unknown or broken entries are ignored, never thrown. */
export function buildChapters(o: Overrides | null | undefined, opts: { includeHidden?: boolean } = {}): Chapter[] {
  const items = o?.items ?? {};
  const added = Array.isArray(o?.added) ? o!.added.filter((a) => a && validPhoto(a.photo) && !FIXED_KINDS.includes(a.kind)) : [];
  return CHAPTERS.map((c) => {
    const base = c.items.map((it, i) => ({ it: patched(it, items[it.id]), order: items[it.id]?.order ?? (i + 1) * 10, hidden: !!items[it.id]?.hidden }));
    const extra = added.filter((a) => a.kind === c.id).map((a, i) => ({ it: addedItem(a), order: a.order ?? 1000 + i, hidden: !!a.hidden }));
    let list = [...base, ...extra].sort((a, b) => a.order - b.order);
    if (FIXED_KINDS.includes(c.id)) list = [...list.filter((x) => isGroup(x.it)).map((x) => ({ ...x, hidden: false })), ...list.filter((x) => !isGroup(x.it))];
    if (!opts.includeHidden) {
      const shown = list.filter((x) => !x.hidden);
      list = shown.length ? shown : list.slice(0, 1); // a chapter never ends up empty
    }
    const lead = o?.chapters?.[c.id]?.lead?.trim();
    return { ...c, lead: lead || c.lead, items: list.map((x) => x.it) };
  });
}

export const itemsOf = (chapters: readonly Chapter[]): Record<string, Item> =>
  Object.fromEntries(chapters.flatMap((c) => c.items.map((i) => [i.id, i])));

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
/** "eleven", "Five", "23": counts in words the way the page's copy writes them. */
export const countWord = (n: number, capital = false) => {
  const w = WORDS[n] ?? String(n);
  return capital ? w[0].toUpperCase() + w.slice(1) : w;
};
