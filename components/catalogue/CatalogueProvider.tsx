"use client";
// Holds the open design sheet and the sample slip for the whole page. Server-rendered buttons ask for them with
// data-open="<id>" (with data-shade="<name>" to open it in that shade) and data-open-slip; the URL carries the open design (?d=&s=) so it can be shared and Back closes it.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { chapterIn, shadeByName, type Chapter, type Item } from "@/lib/catalogue";
import { itemsOf } from "@/lib/catalogue-overrides";
import { deepLinkSearch, parseDeepLink } from "@/lib/deeplink";
import type { SlipLine } from "@/lib/slip";
import SampleSlip from "./SampleSlip";
import Sheet from "./Sheet";
import { useSlip } from "./useSlip";

export type CatalogueApi = {
  openItem(id: string, from?: HTMLElement | null, shade?: string | null): void;
  openSlip(): void;
  slip: SlipLine[];
  /** This buyer's slip number, and the quiet note to our lead tracker when they go to WhatsApp. */
  slipRef: string;
  record(lines: readonly SlipLine[], who?: { name?: string; phone?: string }): void;
  addLine(l: SlipLine): void;
  removeLine(i: number): void;
  setQty(i: number, qty: string): void;
};

const Ctx = createContext<CatalogueApi | null>(null);
export type CatalogueData = { chapters: readonly Chapter[]; items: Readonly<Record<string, Item>>; chapterOf(it: Item): Chapter };
const DataCtx = createContext<CatalogueData | null>(null);
/** The catalogue as this page was rendered with it, including changes made in the admin. */
export function useCatalogueData(): CatalogueData {
  const c = useContext(DataCtx);
  if (!c) throw new Error("useCatalogueData needs CatalogueProvider");
  return c;
}
export function useCatalogue(): CatalogueApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCatalogue needs CatalogueProvider");
  return c;
}

export type SheetState = { id: string; shade: string | null; from: HTMLElement | null; opened: number };
const hist = (f: () => void) => {
  try {
    f();
  } catch {
    /* some embedded browsers refuse history changes */
  }
};
const here = (search: string) => `${location.pathname}${search}${location.hash}`;

export default function CatalogueProvider({ chapters, children }: { chapters: readonly Chapter[]; children: ReactNode }) {
  const data = useMemo<CatalogueData>(() => ({ chapters, items: itemsOf(chapters), chapterOf: (it) => chapterIn(chapters, it) }), [chapters]);
  const ITEMS = data.items;
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const { slip, slipRef, record, addLine, removeLine, setQty } = useSlip(ITEMS);
  const [slipOpen, setSlipOpen] = useState(false);
  const sheetRef = useRef(sheet);
  sheetRef.current = sheet;
  const pushed = useRef(false);
  const lastFocus = useRef<HTMLElement | null>(null);

  const show = useCallback((id: string, from: HTMLElement | null, shade: string | null, push: boolean) => {
    if (!ITEMS[id]) return;
    if (!sheetRef.current) lastFocus.current = document.activeElement as HTMLElement | null;
    setSheet({ id, shade, from, opened: Date.now() });
    const url = here(deepLinkSearch(id, shade));
    if (push && location.search !== deepLinkSearch(id, shade)) {
      hist(() => history.pushState(null, "", url));
      pushed.current = true;
    }
  }, [ITEMS]);

  const close = useCallback((fromPop = false) => {
    if (!sheetRef.current) return;
    setSheet(null);
    if (!fromPop) {
      if (pushed.current) hist(() => history.back());
      else hist(() => history.replaceState(null, "", here("")));
    }
    pushed.current = false;
    lastFocus.current?.focus({ preventScroll: true });
  }, []);

  const shut = useCallback(() => close(), [close]); // a click handler would pass its event as fromPop

  const setShade = useCallback((shade: string | null) => {
    const s = sheetRef.current;
    if (!s) return;
    setSheet({ ...s, shade });
    hist(() => history.replaceState(history.state, "", here(deepLinkSearch(s.id, shade))));
  }, []);

  const step = useCallback((dir: 1 | -1) => {
    const s = sheetRef.current;
    if (!s) return;
    const list = data.chapterOf(ITEMS[s.id]).items;
    if (list.length < 2) return;
    const next = list[(list.findIndex((i) => i.id === s.id) + dir + list.length) % list.length];
    const shade = shadeByName(next, s.shade)?.[0] ?? null;
    setSheet({ id: next.id, shade, from: null, opened: s.opened });
    hist(() => history.replaceState(history.state, "", here(deepLinkSearch(next.id, shade))));
  }, [ITEMS, data]);

  const openItem = useCallback((id: string, from?: HTMLElement | null, shade?: string | null) => show(id, from ?? null, shade ?? null, true), [show]);
  const slipOpenRef = useRef(false);
  const openSlip = useCallback(() => {
    if (slipOpenRef.current) return;
    slipOpenRef.current = true;
    setSlipOpen(true);
    hist(() => history.pushState(history.state, "", location.href)); // so Back closes the slip, not the site
  }, []);

  // buttons rendered on the server
  useEffect(() => {
    const click = (e: MouseEvent) => {
      const t = e.target as Element | null;
      const o = t?.closest<HTMLElement>("[data-open]");
      if (o && !o.closest("#cat-sheet")) {
        e.preventDefault();
        const copy = o.closest(".cat-copy");
        openItem(o.dataset.open!, copy ? copy.parentElement?.querySelector<HTMLElement>(".cat-stage") : o, o.dataset.shade);
        return;
      }
      if (t?.closest("[data-open-slip]")) {
        e.preventDefault();
        openSlip();
      }
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, [openItem, openSlip]);

  // a shared link, and the Back and Forward buttons
  useEffect(() => {
    const dl = parseDeepLink(location.search, ITEMS);
    if (dl) show(dl.id, null, dl.shade, false);
    else if (location.search.includes("d=")) hist(() => history.replaceState(history.state, "", here("")));
    const pop = () => {
      if (slipOpenRef.current) {
        slipOpenRef.current = false;
        setSlipOpen(false);
        return;
      }
      const d = parseDeepLink(location.search, ITEMS);
      if (!d) close(true);
      else if (!sheetRef.current) show(d.id, null, d.shade, false);
    };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, [show, close, ITEMS]);

  const api = useMemo<CatalogueApi>(
    () => ({ openItem, openSlip, slip, slipRef, record, addLine, removeLine, setQty }),
    [openItem, openSlip, slip, slipRef, record, addLine, removeLine, setQty],
  );
  const closeSlip = useCallback(() => {
    if (!slipOpenRef.current) return;
    slipOpenRef.current = false;
    setSlipOpen(false);
    hist(() => history.back());
  }, []);

  return (
    <DataCtx.Provider value={data}>
    <Ctx.Provider value={api}>
      {children}
      <Sheet state={sheet} onShade={setShade} onStep={step} onClose={shut} />
      <SampleSlip open={slipOpen} onClose={closeSlip} />
    </Ctx.Provider>
    </DataCtx.Provider>
  );
}
