import "server-only";
import { CHAPTERS, ITEMS, type Item } from "@/lib/catalogue";
import { EMPTY_OVERRIDES, buildChapters, isGroup, itemsOf, type Overrides } from "@/lib/catalogue-overrides";
import { OVERRIDES_PATH, loadOverrides } from "@/lib/catalogue-live";
import { readRecent } from "./store";

/** Every design, hidden ones included, with what the admin needs to know about each. */
export async function adminCatalogue() {
  const o = await loadOverrides();
  const chapters = buildChapters(o, { includeHidden: true });
  const builtIn = new Map(CHAPTERS.flatMap((c) => c.items.map((it, i) => [it.id, { it, order: (i + 1) * 10 }] as const)));
  const info = (it: Item) => {
    const added = o.added?.find((a) => a.id === it.id);
    const patch = o.items?.[it.id];
    const fixed = isGroup(it);
    return {
      item: it,
      added: !!added,
      fixed,
      changed: !!patch && Object.keys(patch).length > 0,
      hidden: !fixed && !!(added ? added.hidden : patch?.hidden),
      order: added ? (added.order ?? 1000 + o.added.filter((a) => a.kind === it.kind).indexOf(added)) : (patch?.order ?? builtIn.get(it.id)?.order ?? 0),
      original: builtIn.get(it.id)?.it,
    };
  };
  return { overrides: o, chapters: chapters.map((c) => ({ chapter: c, original: CHAPTERS.find((x) => x.id === c.id)!, entries: c.items.map(info) })) };
}

/** Every design by id, for showing a slip with pictures. A catalogue up to a minute old is fine here, and a failed read isn't worth an error page. */
export async function slipItems(): Promise<Readonly<Record<string, Item>>> {
  try {
    return itemsOf(buildChapters(await readRecent<Overrides>(OVERRIDES_PATH, EMPTY_OVERRIDES, 60_000), { includeHidden: true }));
  } catch {
    return ITEMS;
  }
}
