import "server-only";
import { CHAPTERS, type Kind, type Product } from "@/lib/catalogue";
import { EMPTY_OVERRIDES, FIXED_KINDS, isGroup, validPhoto, type AddedItem, type ItemPatch, type Overrides, type Photo } from "@/lib/catalogue-overrides";
import { OVERRIDES_PATH } from "@/lib/catalogue-live";
import { PRODUCTS } from "@/lib/site";
import { update } from "./store";

const BUILT_IN = new Set(CHAPTERS.flatMap((c) => c.items.map((i) => i.id)));
const KINDS = new Set<string>(CHAPTERS.map((c) => c.id));

export type ProductForm = {
  name: string; pile: string; desc: string; note: string; sizesText: string; product: string;
  hidden: boolean; order: string; photo: string; // photo: JSON of { base, w, h } or ""
};

const t = (v: string, max: number) => v.replace(/\r\n/g, "\n").trim().slice(0, max);

function toPatch(f: ProductForm, fixed: boolean): ItemPatch {
  const p: ItemPatch = {};
  if (f.name.trim()) p.name = t(f.name, 80);
  if (f.pile.trim()) p.pile = t(f.pile, 60);
  if (f.desc.trim()) p.desc = t(f.desc, 600);
  p.note = t(f.note, 300);
  if (f.sizesText.trim()) p.sizesText = t(f.sizesText, 80);
  if ((PRODUCTS as readonly string[]).includes(f.product)) p.product = f.product as Product;
  if (!fixed) p.hidden = f.hidden;
  const o = Number(f.order);
  if (f.order.trim() && Number.isFinite(o)) p.order = Math.max(-9999, Math.min(9999, Math.round(o)));
  if (f.photo) {
    try {
      const ph = JSON.parse(f.photo) as Photo;
      if (validPhoto(ph)) p.photo = { base: ph.base, w: Math.round(ph.w), h: Math.round(ph.h) };
    } catch {
      /* ignored: an unreadable photo field keeps the current photo */
    }
  }
  return p;
}

const stamp = (o: Overrides) => {
  o.updatedAt = new Date().toISOString();
};

/** Saves changes to a built-in design or one added in the admin. Returns false if the id is unknown. */
export async function saveItem(id: string, f: ProductForm): Promise<boolean> {
  return update<Overrides, boolean>(OVERRIDES_PATH, EMPTY_OVERRIDES, (o) => {
    o.items ??= {};
    o.added ??= [];
    const added = o.added.find((a) => a.id === id);
    if (added) {
      const fixed = false;
      Object.assign(added, toPatch(f, fixed));
      stamp(o);
      return true;
    }
    if (!BUILT_IN.has(id)) return false;
    const kind = CHAPTERS.find((c) => c.items.some((i) => i.id === id))!.id;
    const prev = o.items[id] ?? {};
    const next = toPatch(f, isGroup({ id, kind }));
    o.items[id] = { ...next, photo: next.photo ?? prev.photo };
    stamp(o);
    return true;
  });
}

/** Puts a built-in design back as it was in the code: text, photo, visibility and position. */
export async function resetItem(id: string) {
  await update<Overrides>(OVERRIDES_PATH, EMPTY_OVERRIDES, (o) => {
    if (o.items) delete o.items[id];
    stamp(o);
  });
}

export async function addItem(kind: string, f: ProductForm): Promise<{ id: string } | { error: string }> {
  if (!KINDS.has(kind) || FIXED_KINDS.includes(kind as Kind)) return { error: "Designs can't be added to that chapter." };
  const patch = toPatch(f, false);
  if (!patch.name || !patch.pile || !patch.desc) return { error: "Add a name, a short tag and a description." };
  if (!patch.photo) return { error: "Add a photo." };
  const base = patch.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "design";
  return update<Overrides, { id: string }>(OVERRIDES_PATH, EMPTY_OVERRIDES, (o) => {
    o.added ??= [];
    const taken = new Set([...BUILT_IN, ...o.added.map((a) => a.id)]);
    let id = base, n = 2;
    while (taken.has(id)) id = `${base}-${n++}`;
    const item: AddedItem = { ...patch, id, kind: kind as Kind, name: patch.name!, pile: patch.pile!, desc: patch.desc!, photo: patch.photo!, addedAt: new Date().toISOString() };
    o.added.push(item);
    stamp(o);
    return { id };
  });
}

export async function deleteAddedItem(id: string) {
  await update<Overrides>(OVERRIDES_PATH, EMPTY_OVERRIDES, (o) => {
    o.added = (o.added ?? []).filter((a) => a.id !== id);
    stamp(o);
  });
}

export async function saveChapterLead(kind: string, lead: string) {
  if (!KINDS.has(kind)) return;
  await update<Overrides>(OVERRIDES_PATH, EMPTY_OVERRIDES, (o) => {
    o.chapters ??= {};
    o.chapters[kind as Kind] = { lead: t(lead, 400) };
    stamp(o);
  });
}
