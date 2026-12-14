import "server-only";
import { CHAPTERS, type Item } from "@/lib/catalogue";
import { buildChapters, FIXED_KINDS } from "@/lib/catalogue-overrides";
import { loadOverrides } from "@/lib/catalogue-live";

/** Every design, hidden ones included, with what the admin needs to know about each. */
export async function adminCatalogue() {
  const o = await loadOverrides();
  const chapters = buildChapters(o, { includeHidden: true });
  const builtIn = new Map(CHAPTERS.flatMap((c) => c.items.map((it, i) => [it.id, { it, order: (i + 1) * 10 }] as const)));
  const info = (it: Item) => {
    const added = o.added?.find((a) => a.id === it.id);
    const patch = o.items?.[it.id];
    const fixed = FIXED_KINDS.includes(it.kind);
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
