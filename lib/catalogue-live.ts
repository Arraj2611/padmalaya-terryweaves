import "server-only";
// The catalogue the public pages render: built-in data plus the admin's changes from the private store.
import type { Chapter } from "./catalogue";
import { EMPTY_OVERRIDES, buildChapters, type Overrides } from "./catalogue-overrides";
import { StoreMissing, readJson } from "./admin/store";

export const OVERRIDES_PATH = "catalogue/overrides.json";

export async function loadOverrides(): Promise<Overrides> {
  return (await readJson<Overrides>(OVERRIDES_PATH, EMPTY_OVERRIDES)).data;
}

/**
 * For the public catalogue page. With no store connected it shows the built-in catalogue. A failed read during a
 * build also falls back, so a store outage can't break a deploy; at any other time it throws, so the page keeps
 * serving its last good copy instead of quietly undoing the admin's changes.
 */
export async function getChapters(): Promise<Chapter[]> {
  try {
    return buildChapters(await loadOverrides());
  } catch (err) {
    if (err instanceof StoreMissing || process.env.NEXT_PHASE === "phase-production-build") {
      if (!(err instanceof StoreMissing)) console.error("Catalogue overrides unreadable during build; using built-in catalogue", err);
      return buildChapters(EMPTY_OVERRIDES);
    }
    throw err;
  }
}
