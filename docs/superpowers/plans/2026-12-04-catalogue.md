# Catalogue Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `/catalogue` ("The Sample Room") to the Padmalaya site. It has six product chapters, each with a one-time unveiling. It also has a design sheet with a live shade preview, sizes drawn to scale, and a sample slip that sends on WhatsApp or by email. Site-wide product facts are updated to match.

**Architecture:**
- **Server:** a static App Router page. All text and images are in the server HTML.
- **Client:** small islands add the unveilings (GSAP + IntersectionObserver), the sheet, the slip and the chapter navigation. A single client provider holds the slip and the open sheet. It catches clicks on server-rendered `[data-open]` and `[data-open-slip]` buttons.
- **Data and pure logic:** typed `lib/` modules, covered by Vitest.
- **UI behaviour:** checked by a Playwright script run against `next start` in the cloud workspace.

**Tech Stack:**
- Next.js 16 (App Router), React 19, TypeScript (strict), GSAP 3.15, plain CSS, WebGL1.
- Vitest (dev only).
- Python Playwright (workspace only; not in the repo).

**Spec:** `docs/superpowers/specs/2026-12-03-catalogue-design.md`. Its §17 amendments win over earlier sections.

**Reference build:** the approved demo, artifact `417a0df4-e2d6-458f-a81e-4e7bfddbd809` (https://claude.ai/artifact/95x85WXbt8Dp25EdrtZg6U). The workspace copy is at `/home/claude/demo` (`index.html`, `app.js`, `img/`). Port markup, CSS, copy and animation timings from it unless this plan says otherwise.

## Global Constraints

**Dependencies and code style**
- No new runtime dependency. `vitest` is the only new devDependency.
- Catalogue CSS lives in `app/catalogue/catalogue.css`, and every class there starts with `cat-`.
- Reuse the site tokens: `--cotton --paper --indigo --indigo-deep --ink --muted --gold --zari --madder --line --f-display --f-body --twill --ease-out`.
- Reuse the site classes: `.wrap .btn .btn-quiet .thread-link .sr-only .skip`.

**Copy**
- Copy comes from the demo. Never write any of these phrases:
  - "within a day"
  - "sample photo"
  - "dye card"
  - "from one mill"
  - "can't fade"
  - "hard-wearing"
  - "steady on repeat orders"
  - "packed together"
- Chaddars and bouquets are "offered" or "supplied". Only terry says "woven on our own looms".
- The shade note reads exactly: "Colours on screen are a guide only."

**Facts (exact)**
- **Terry:**

  | Size | GSM |
  |---|---|
  | 1421 | 50–130 GSM |
  | 1938 | 90–150 GSM |
  | 2754 | 250–350 GSM |
  | 3060 | 300–600 GSM |
  | 3672 | 450–750 GSM |

- **Napkins:** 12″ × 18″, 14″ × 21″, 19″ × 32″.
- **Jacquard:** 6090, 72100.
- **Patta:** 18″ × 120″, 36″ × 72″, 60″ × 90″, 8′ × 10′, 10′ × 10′, 15′ × 10′.
- **Bouquet note:** "Logo print on request. Sold per piece, with a minimum of about 20 pieces depending on the order."
- **Mat shades:** Royal blue (as shown), then Beige, White, Brown, Maroon, Charcoal.

**Shades** (the 12, from spec §6.5)
- Rose `#E3316C`, Crimson `#DD2D4B`, Coral `#E96546`, Saffron `#EC8204`
- Mustard `#C49D13`, Sunflower `#F0C405`, Leaf `#53973B`, Jade `#51BB8D`
- Peacock `#0299B4`, Azure `#1887C5`, Royal `#3E5EAA`, Plum `#653F6E`

**Motion**
- Each unveiling plays once per page view.
- With `prefers-reduced-motion: reduce`, the final state shows at once and there are no flyers.
- A stage that is already on screen or above the viewport when the page hydrates shows its final state. It is never hidden after it has been seen.

**Images**
- `public/catalogue/<base>-480.webp` and `<base>-960.webp`, never upscaled. Dye maps are `public/catalogue/maps/<map>.png`.

**Commits** (on the device repo `~/mnt/deploy`)
- Author `rajeevaken03 <rajeevaken03@gmail.com>`. No co-author or session lines.
- `git -c core.fileMode=false`, staging explicit paths only.
- After each commit, move every `.git/**/*.lock` to `.git/stale-<name>-<sha>-lock`.
- Never push.
- Files reach the device as a tarball in `Claude outputs/`, unpacked with Python (`open(path, "wb")`). Delete is not allowed in that folder.

**Layout**
- Works from 360 px up.
- Below 1440 px, a bottom dock replaces the rail.

## Review Focus

1. **Bad deep links.** `?d=nope`, or `?d=robe&s=crimson` (the robe has no shades). The page loads with no sheet for an unknown id, and opens "As shown" for a bad shade. No console error. *Owned by Task 2 (unit) and Task 5 (e2e).*
2. **Corrupt or stale saved slip.** Non-JSON, wrong shapes, unknown ids, bad hex values, more than 30 lines. The slip loads the valid lines only and never throws. *Owned by Task 2 (unit) and Task 6 (e2e).*
3. **No WebGL** (old phone, blocked GPU). The sheet shows the render. Shade chips still select and are recorded in the slip. No console error. *Owned by Task 5 (e2e).*
4. **Back button.** Back closes an open sheet and stays on `/catalogue`. Closing a sheet that was opened from a deep link does not leave the site. *Owned by Task 5 (e2e).*
5. **Email send failures.** A 400 or 502 response, or no network, shows the API's message inline. The slip is kept and WhatsApp still works. A send within 3 s of opening the slip is held until 3.1 s, so the spam trap never silently drops it. *Owned by Task 6 (e2e).*

---

## File Structure

| Path | Responsibility |
|---|---|
| `vitest.config.ts` | Vitest with `@` → repo root, node env, `lib/**/*.test.ts` |
| `lib/catalogue.ts` | All catalogue data and lookups |
| `lib/slip.ts` | Slip line type, WhatsApp and email text, safe parse |
| `lib/deeplink.ts` | `?d=&s=` parse and build |
| `lib/scale.ts` | Sizes-to-scale geometry |
| `lib/dye.ts` | WebGL1 dye renderer |
| `lib/site.ts` (mod) | Adds `"Napkin bouquets"` to `PRODUCTS`; hosts `ORDER_HINTS` (moved from `OrderForm`) |
| `lib/loupe.ts` (mod) | Pick glass also reads a canvas |
| `app/catalogue/page.tsx` | Server page: metadata, JSON-LD, composition |
| `app/catalogue/catalogue.css` | Catalogue styles |
| `app/catalogue/opengraph-image.jpg` + `.alt.txt` | Share image |
| `components/catalogue/Pic.tsx` | `<img>` with 480/960 srcset |
| `components/catalogue/CatalogueHero.tsx` | Cover, still life, bale cards |
| `components/catalogue/Chapter.tsx` | Chapter head and body per kind |
| `components/catalogue/ItemCard.tsx` | Card button |
| `components/catalogue/CloseSection.tsx` | Close section |
| `components/catalogue/StillLife.tsx` | Client: entrance and pointer parallax |
| `components/catalogue/ChapterNav.tsx` | Client: rail, dock, desktop slip pill |
| `components/catalogue/unveil/useUnveil.ts` | The once-only unveil hook |
| `components/catalogue/unveil/{Stack,Fan,Bloom,Steam,Loom,Stripes}.tsx` | The six stages |
| `components/catalogue/CatalogueProvider.tsx` | Client context, click delegation, mounts Sheet and SampleSlip |
| `components/catalogue/Sheet.tsx` | Design sheet |
| `components/catalogue/SampleSlip.tsx` | Slip panel with WhatsApp, copy and email |
| `components/catalogue/useSlip.ts` | localStorage-backed slip state |
| `components/catalogue/SizeScale.tsx` | Drawing plus table or read-out |
| `components/Header.tsx`, `Products.tsx`, `OrderForm.tsx`, `Footer.tsx` (mod) | Site-wide updates |
| Workspace only: `/home/claude/qa/cat_e2e.py` | Named Playwright checks; exits 1 on any FAIL |
| Workspace only: `/home/claude/qa/serve.sh` | `npm run build && npx next start -p 3100` |

**Build loop (workspace):** `cd /home/claude/repo && npx tsc --noEmit && npx vitest run && bash /home/claude/qa/serve.sh && python3 /home/claude/qa/cat_e2e.py <checks…>`

---

### Task 1: Spec, plan, test runner, data and images

**Files:**
- Create:
  - `docs/superpowers/specs/2026-12-03-catalogue-design.md`
  - `docs/superpowers/plans/2026-12-04-catalogue.md`
  - `vitest.config.ts`
  - `lib/catalogue.ts`, `lib/catalogue.test.ts`
  - `public/catalogue/**`
- Modify:
  - `package.json` and `package-lock.json` (add `vitest` and the script `"test": "vitest run"`)
  - `lib/site.ts`
  - `components/OrderForm.tsx` (import `ORDER_HINTS` instead of its local `HINTS`)

**Interfaces — Produces:**
```ts
export type Shade = readonly [name: string, hex: string];
export type SizeRow = { code: string; inch: string; cm: string; gsm?: string; use?: string; w: number; h: number };
export type Kind = "terry" | "napkins" | "bouquets" | "bath" | "jacquard" | "patta";
export type Item = {
  id: string; kind: Kind; name: string; pile: string; desc: string; note?: string;
  img: string; w: number; h: number; alt: string;
  real?: readonly [string, string]; realName?: string;
  map?: string; L?: readonly number[];
  shades?: readonly Shade[]; sizes?: readonly SizeRow[]; sizesText?: string;
  product: (typeof PRODUCTS)[number];
};
export type Chapter = {
  id: Kind; n: number; title: string; tag: string; lead: string;
  facts: readonly (readonly [string, string])[]; items: readonly Item[];
  tone: "cotton" | "paper" | "shell" | "mist" | "deep";
};
export const SHADES: readonly Shade[];
export const MAT_SHADES: readonly Shade[];
export const TERRY_SIZES: readonly SizeRow[];
export const NAPKIN_SIZES: readonly SizeRow[];
export const PATTA_SIZES: readonly SizeRow[];
export const CHAPTERS: readonly Chapter[];
export const ITEMS: Readonly<Record<string, Item>>;
export const FORBIDDEN: readonly RegExp[]; // the Global Constraints phrases
export function chapterOf(item: Item): Chapter;
export function imgSrc(base: string, w: 480 | 960): string;  // "/catalogue/<base>-<w>.webp"
export function mapSrc(map: string): string;                 // "/catalogue/maps/<map>.png"
export function shadeByName(item: Item, name: string | null): Shade | undefined; // case-insensitive
```

`lib/site.ts` additions:
- `PRODUCTS` gains `"Napkin bouquets"` before `"More than one"`.
- `ORDER_HINTS: Record<(typeof PRODUCTS)[number], string>`. It holds the current HINTS, plus `"Napkin bouquets": "Format, colours, logo or plain, quantity, event date, delivery city"`.

- [ ] **Step 1: Install the test runner.**
  - Run `npm i -D vitest`.
  - Add the `test` script.
  - Write `vitest.config.ts`.
- [ ] **Step 2: Write `lib/catalogue.test.ts`.**

```ts
it("orders the six chapters", () => expect(CHAPTERS.map((c) => c.id)).toEqual(["terry", "napkins", "bouquets", "bath", "jacquard", "patta"]));
it("counts the range", () => expect(CHAPTERS.map((c) => c.items.length)).toEqual([11, 5, 4, 3, 1, 1]));
it("has unique ids", () => expect(new Set(Object.keys(ITEMS)).size).toBe(25));
it("pins terry sizes and GSM", () => expect(TERRY_SIZES.map((s) => [s.code, s.gsm])).toEqual([["1421", "50–130 GSM"], ["1938", "90–150 GSM"], ["2754", "250–350 GSM"], ["3060", "300–600 GSM"], ["3672", "450–750 GSM"]]));
it("pins napkin, Jacquard and Patta sizes", () => {
  expect(NAPKIN_SIZES.map((s) => s.inch)).toEqual(["12″ × 18″", "14″ × 21″", "19″ × 32″"]);
  expect(ITEMS.jacquard.sizes!.map((s) => s.code)).toEqual(["6090", "72100"]);
  expect(PATTA_SIZES.map((s) => s.code)).toEqual(["18″ × 120″", "36″ × 72″", "60″ × 90″", "8′ × 10′", "10′ × 10′", "15′ × 10′"]);
});
it("ships every image at 480 and 960", () => { for (const it of Object.values(ITEMS)) for (const w of [480, 960] as const) expect(existsSync(`public${imgSrc(it.img, w)}`), it.img).toBe(true); });
it("ships a dye map, one L per towel and two real colours for every dyeable item", () => {
  for (const it of Object.values(ITEMS).filter((i) => i.map)) {
    expect(existsSync(`public${mapSrc(it.map!)}`)).toBe(true);
    expect(it.L!.length).toBe(it.kind === "bath" ? 1 : 2);
    expect(it.real).toHaveLength(2);
  }
});
it("uses only valid shade hexes", () => { for (const [, h] of [...SHADES, ...MAT_SHADES]) expect(h).toMatch(/^#[0-9A-F]{6}$/); });
it("keeps unconfirmed claims out", () => { const all = JSON.stringify(CHAPTERS); for (const re of FORBIDDEN) expect(all).not.toMatch(re); });
it("maps every item to an enquiry product with a hint", () => {
  for (const it of Object.values(ITEMS)) expect(PRODUCTS).toContain(it.product);
  for (const p of PRODUCTS) expect(ORDER_HINTS[p]).toBeTruthy();
});
```

- [ ] **Step 3: Run the tests and watch them fail.** Run `npx vitest run lib/catalogue.test.ts`. Expected: FAIL, because the module is missing.
- [ ] **Step 4: Make the images.**
  - Write and run `/home/claude/qa/make_images.py`. It reads `/home/claude/demo/img/*.webp`, skipping `bath-stack` and `meta`.
  - It writes `public/catalogue/<base>-480.webp` and `<base>-960.webp` at width `min(target, source)`, quality 82, method 6.
  - It copies `m-*.png` to `public/catalogue/maps/`.
- [ ] **Step 5: Write `lib/catalogue.ts` and the `lib/site.ts` changes.**
  - Port the arrays from demo `app.js` (`SHADES`, `MAT_SHADES`, `TSIZES`, `NSIZES`, `PSIZES`, `T`, `N`, `B`, `BATH`, `CHAD`), renaming fields to the types above.
  - Take the chapter tags, leads and facts from demo `index.html`.
  - Item ids are as in the demo. The zigzag napkin's id is `zigzag-napkin` and its image base is `n-zigzag-brick-napkin`.
  - Products:

    | Item kind | `product` |
    |---|---|
    | terry | "Terry towels" |
    | napkins | "Napkins" |
    | bouquets | "Napkin bouquets" |
    | robe | "Bath robes" |
    | mat | "Bath mats" |
    | sets | "More than one" |
    | jacquard | "Jacquard chaddars" |
    | patta | "Patta chaddars" |

  - In `OrderForm.tsx`, switch to `ORDER_HINTS`.
- [ ] **Step 6: Run the tests again.** Run `npx vitest run && npx tsc --noEmit`. Expected: all PASS, and tsc is clean.
- [ ] **Step 7: Commit on the device.** Message: "Catalogue: design, plan, data and images".

---

### Task 2: Slip text and deep links

**Files:**
- Create: `lib/slip.ts`, `lib/slip.test.ts`, `lib/deeplink.ts`, `lib/deeplink.test.ts`

**Interfaces:**
- **Consumes:** `ITEMS`, `shadeByName` (Task 1); `waLink`, `PRODUCTS` (`lib/site.ts`).
- **Produces:**

```ts
export type SlipLine = { id: string; shade: string; hex: string; sizes: string[]; qty: string };
export const SLIP_KEY = "padmalaya-slip-v1";
export const SLIP_MAX = 30;
export function describeLine(l: SlipLine): string;
export function slipText(lines: readonly SlipLine[]): string;
export function parseSlip(raw: string | null): SlipLine[];
export function enquiryProduct(lines: readonly SlipLine[]): (typeof PRODUCTS)[number];
export function waSlipLink(lines: readonly SlipLine[]): string;
export type DeepLink = { id: string; shade: string | null };
export function parseDeepLink(search: string): DeepLink | null;
export function deepLinkSearch(id: string | null, shadeName?: string | null): string;
```

- [ ] **Step 1: Write the failing tests.**

```ts
const L = (o: Partial<SlipLine>): SlipLine => ({ id: "peacock", shade: "", hex: "", sizes: [], qty: "", ...o });
it("describes a terry line", () => expect(describeLine(L({ shade: "Crimson", hex: "#DD2D4B", sizes: ["2754", "3060"], qty: "500" }))).toBe("Peacock terry towel, shade Crimson, sizes 2754, 3060, quantity 500"));
it("describes a napkin and a bouquet", () => {
  expect(describeLine(L({ id: "plain", sizes: ["12″ × 18″"] }))).toBe("Plain napkin, size 12″ × 18″");
  expect(describeLine(L({ id: "cone" }))).toBe("Rose Cone");
});
it("writes the WhatsApp text", () => expect(slipText([L({ qty: "500" }), L({ id: "mat", shade: "Maroon" })])).toBe("Hello Padmalaya Terryweaves, I'd like a quote for these, from your online catalogue:\n\n1. Peacock terry towel, quantity 500\n2. Bath Mats, shade Maroon\n\nThank you."));
it("survives bad storage", () => {
  expect(parseSlip(null)).toEqual([]);
  expect(parseSlip("{")).toEqual([]);
  expect(parseSlip('{"a":1}')).toEqual([]);
});
it("keeps only valid lines", () => {
  const raw = JSON.stringify([{ id: "nope" }, { id: "peacock", hex: "red", sizes: ["2754", 7], qty: 5 }, ...Array(40).fill({ id: "plain" })]);
  const out = parseSlip(raw);
  expect(out[0]).toEqual({ id: "peacock", shade: "", hex: "", sizes: ["2754"], qty: "" });
  expect(out).toHaveLength(SLIP_MAX);
});
it("picks the enquiry product", () => {
  expect(enquiryProduct([L({}), L({ id: "monogram" })])).toBe("Terry towels");
  expect(enquiryProduct([L({}), L({ id: "cone" })])).toBe("More than one");
});
it("parses deep links", () => {
  expect(parseDeepLink("?d=peacock&s=Crimson")).toEqual({ id: "peacock", shade: "Crimson" });
  expect(parseDeepLink("?d=nope")).toBeNull();
  expect(parseDeepLink("?d=robe&s=crimson")).toEqual({ id: "robe", shade: null });
  expect(parseDeepLink("?d=mat&s=teal")).toEqual({ id: "mat", shade: null });
});
it("builds deep links", () => {
  expect(deepLinkSearch("peacock", "Crimson")).toBe("?d=peacock&s=crimson");
  expect(deepLinkSearch("peacock")).toBe("?d=peacock");
  expect(deepLinkSearch(null)).toBe("");
});
```

- [ ] **Step 2: Run the tests and watch them fail.** Run `npx vitest run lib/slip.test.ts lib/deeplink.test.ts`. Expected: FAIL, because the modules are missing.
- [ ] **Step 3: Implement both modules.** Notes:
  - The terry noun is "terry towel"; the napkin noun is "napkin"; other kinds have none.
  - `parseSlip` keeps strings only. A hex is kept only if it matches `/^#[0-9a-f]{6}$/i`, and only string sizes are kept.
  - `parseDeepLink` returns the canonical shade name from `shadeByName`.
- [ ] **Step 4: Run the tests again.** Run `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: slip text and deep links".

---

### Task 3: Sizes-to-scale geometry

**Files:**
- Create: `lib/scale.ts`, `lib/scale.test.ts`

**Interfaces:**
- **Consumes:** `TERRY_SIZES`, `NAPKIN_SIZES`, `PATTA_SIZES`.
- **Produces:**

```ts
export type ScaleKind = "terry" | "napkins" | "patta";
export type ScalePiece = { x: number; y: number; w: number; h: number; label: string; sub: string; aria: string };
export type ScaleLayout = { width: number; height: number; base: number; fontSize: number; person: { x: number; y: number; w: number; h: number }; pieces: ScalePiece[] };
export function layoutScale(kind: ScaleKind, hostWidth: number): ScaleLayout;
```

**Constants** (from demo `scale()`):

| Constant | Value |
|---|---|
| Height | 280 (terry, napkins), 300 (patta) |
| Space below the base line | 54 |
| Top margin | 18 |
| Person | 170 × 46 cm, drawn 12 px from the left edge |
| Lead (space after the person) | 44 px |
| Gap between pieces | 14 cm, or 48 cm for patta |
| Patta | width `max(hostWidth, 560)`; `k = min((W − 24 − 44)/sumW, (base − 18)/maxH)` |
| Terry and napkins | `k = (base − 18)/maxH`, so the width does not depend on the host |
| Label (`label`) | terry the code; napkins the inches; patta the code |
| Second line (`sub`) | terry the inches; napkins and patta the cm without " cm" |
| Font size | patta 14; otherwise 15 |

- [ ] **Step 1: Write the failing tests.**
  - Pieces are in size order, with `x` increasing and no overlap.
  - `pieces[4].h / pieces[0].h` for terry is within 0.5% of 183/53.
  - `layoutScale("patta", 1096).width === 1096` and `layoutScale("patta", 320).width === 560`.
  - The terry width is equal for hosts 400 and 1400.
  - For patta at hosts 560 and 1096, adjacent label centres are at least `0.56 × fontSize × (len(a) + len(b)) / 2 + 6` apart.
  - The person's label centre is at least 60 px from the first label centre.
- [ ] **Step 2: Run the tests and watch them fail.** Run `npx vitest run lib/scale.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `layoutScale`.**
- [ ] **Step 4: Run the tests again.** Run `npx vitest run`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: sizes-to-scale geometry".

---

### Task 4: Page shell, chapters, cards, cover, close and SEO

**Files:**
- Create:
  - `app/catalogue/page.tsx`, `app/catalogue/catalogue.css`
  - `components/catalogue/{Pic,CatalogueHero,Chapter,ItemCard,CloseSection}.tsx`
  - `/home/claude/qa/{cat_e2e.py,serve.sh}`

**Interfaces:**
- **Consumes:** Task 1 data.
- **Produces** a DOM contract that later tasks rely on:
  - `main#main.cat`
  - `section.cat-ch#<kind>` with `data-tone`, and `h2#h-<kind>`
  - card buttons `button.cat-card[data-open="<id>"]` wrapping a `.cat-plate > img`
  - the "See it large" buttons `button[data-open="jacquard"|"patta"]`
  - slip openers `[data-open-slip]`
  - stage slots `.cat-stage[data-unveil]`, filled by Task 5 components; until then, a plain `Pic`
  - `<SizeScale kind>` placeholders: an empty `div.cat-scale[data-kind]`, until Task 7

**Page details:**
- **Metadata:**
  - title: "Catalogue | Padmalaya Terryweaves: Terry Towels, Napkins, Napkin Bouquets, Bath Linen, Jacquard and Patta Chaddars"
  - description naming all six types
  - canonical `/catalogue`
  - OpenGraph title and description
- **JSON-LD:** an `ItemList` of all 25 items. Each has `name`, `url` `${SITE.url}/catalogue?d=<id>`, and `image` from its 960 file.
- **Page order:** skip link, `Header`, `main`, `Footer`, `Loupe`, `OffscreenPause`. There is no `WhatsAppFloat`, because the dock owns the bottom edge.
- **CSS:** port the demo CSS.
  - Rename every class to `cat-…`.
  - Map the demo tokens: `--deep` → `--indigo-deep`, `--f-d` → `--f-display`, `--f-b` → `--f-body`, `--ease` → `--ease-out`.
  - Chapter tones: shell `#FBF1F0`; mist `linear-gradient(180deg,#EDF2F6,#F7F9FB 60%)`; deep `--indigo-deep` with the demo's radial glow.
  - The sheet and slip sit at z-index 60. The site header is at 50, and the pick glass stays on top at 90.

- [ ] **Step 1: Write the e2e checks** `shell_html`, `shell_render` and `copy_clean` in `cat_e2e.py`.
  - **`shell_html`** fetches `/catalogue` without JS. It asserts:
    - the six h2 texts are present: "Terry Towels", "Napkins", "Napkin Bouquets", "Bath Linen", "Jacquard Chaddars", "Patta Chaddars";
    - there are 25 distinct `data-open` ids;
    - the text "Colours on screen are a guide only." is present;
    - the `ItemList` holds 25 entries;
    - the `<title>` contains "Napkin Bouquets".
  - **`shell_render`** loads the page at 1440×900 and 390×844 and asserts there are no console errors and no horizontal overflow (`scrollWidth == clientWidth`).
  - **`copy_clean`** asserts that `innerText` contains none of the FORBIDDEN phrases.
- [ ] **Step 2: Run the checks and watch them fail.** Run `bash /home/claude/qa/serve.sh && python3 /home/claude/qa/cat_e2e.py shell_html shell_render copy_clean`. Expected: FAIL (404).
- [ ] **Step 3: Implement the page.**
  - Each chapter body follows the demo's chapter layout, with Task 5 stage slots and Task 7 scale slots.
  - Card and still-life images use `Pic`. It sets `srcSet` to "480w, 960w", passes `sizes` from its props, sets `loading="lazy"`, and sets `fetchPriority="high"` only on the hero stack.
- [ ] **Step 4: Run the checks again.** Same command; expect PASS. Then run `npx tsc --noEmit` and `npm run build`; both should be clean.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: page, chapters and cards".

---

### Task 5: Unveilings, navigation, the sheet, dye and deep links

**Files:**
- Create:
  - `components/catalogue/unveil/{useUnveil.ts,Stack.tsx,Fan.tsx,Bloom.tsx,Steam.tsx,Loom.tsx,Stripes.tsx}`
  - `components/catalogue/{StillLife,ChapterNav,CatalogueProvider,Sheet}.tsx`
  - `lib/dye.ts`
- Modify:
  - `lib/loupe.ts`: `Info` accepts `{ img: HTMLImageElement | HTMLCanvasElement; w; h }`, and the scale uses `naturalWidth` or `width`
  - `app/catalogue/page.tsx`: wire the components in

**Interfaces:**
- **Consumes:** Tasks 1, 2 and 4; `Reveal` and `loadImage` (`lib/reveal.ts`); `inspect` and `attachLoupe` (`lib/loupe.ts`).
- **Produces:**

```ts
export type Unveil = { hide(): void; play(): void };
export function useUnveil<T extends HTMLElement>(ref: React.RefObject<T | null>, build: (el: T) => Unveil): void;
export class Dye {
  static create(canvas: HTMLCanvasElement): Dye | null;
  load(img: HTMLImageElement, map: HTMLImageElement, L: readonly number[], hex: string | null): void;
  set(hex: string | null, animate: boolean): void;
  resize(): void;
}
export type CatalogueApi = {
  openItem(id: string, from?: HTMLElement | null): void; openSlip(): void;
  slip: SlipLine[]; addLine(l: SlipLine): void; removeLine(i: number): void; setQty(i: number, qty: string): void;
};
export function useCatalogue(): CatalogueApi;
```

**Behaviour, as in the demo, with these specifics:**
- **`useUnveil`:**
  - It does nothing under reduced motion, or when the element's top is already above `innerHeight` at mount.
  - Otherwise it calls `hide()`, then `play()` once when the IntersectionObserver hits threshold .28.
- **Stages:**
  - Stack renders the tower bands and the ledger.
  - Bloom renders the ribbon SVG and the four bouquet buttons. The ribbon is `visibility:hidden` until `hide()` runs.
  - Steam's `.cat-soft` starts at opacity 0 in CSS.
  - Loom drives `Reveal` with 14 passes, `pass` 136 ms, and draws the demo shuttle.
  - Stripes uses 10 bands.
- **Provider:**
  - Catches clicks on `[data-open]` and `[data-open-slip]` in the document.
  - On mount, opens `parseDeepLink(location.search)` with no flyer.
  - Open uses `history.pushState`, adding `deepLinkSearch` and keeping the hash. Shade changes and next/previous use `replaceState`.
  - Close goes back only if this page pushed the entry; otherwise it calls `replaceState(pathname + hash)`.
  - On popstate: no `d` and the sheet is open → close; a valid `d` and the sheet is closed → open.
  - Every `history` call is wrapped in try/catch.
- **Sheet** (`role=dialog`, `aria-modal`, labelled by `#cat-sheet-title`):
  - **Shades:** a `role=radiogroup` with the "As shown" chip first.
  - **Sizes:** buttons that use `aria-pressed`.
  - **Moving between designs:** ←/→, swipe of 50 px or more, Esc, and a focus trap.
  - **Flyer:** the card image flies in over 0.6 s.
  - **Dye:** `Dye.create`, plus `inspect.set(canvas, { img: canvas, w, h })`. Without a `Dye`, the base image shows.
  - **WhatsApp:** `waLink` with `describeLine`.
- **ChapterNav:**
  - The rail shows at 1440 px and up. A `.is-away` class hides it unless a chapter crosses the middle band (rootMargin `-45% 0px -50% 0px`), and `.on-dark` is set on dark chapters.
  - The dock shows below 1440 px and hides on scroll down.
  - The desktop slip pill sits bottom-right.
  - Every active link gets `aria-current="true"`.

- [ ] **Step 1: Write the e2e checks** `unveil_end`, `unveil_reduced`, `nav_rail`, `sheet_flow`, `sheet_deeplink`, `sheet_nowebgl` and `sheet_back`.
  - **`unveil_end`** scrolls to each stage, waits 2.8 s, and asserts no element inside `.cat-stage` has computed opacity 0. Exceptions: the ribbon, `.cat-soft`, the wisps and the stripe bars.
  - **`unveil_reduced`** repeats that under `reduced_motion="reduce"` with no wait.
  - **`nav_rail`** scrolls to `#bath` and asserts the rail link "Bath Linen" has `aria-current="true"`. At the cover, the rail has `.is-away`.
  - **`sheet_flow`:**
    - Clicking the Peacock card shows the dialog titled "Peacock", and the URL search is `?d=peacock`.
    - ArrowRight moves to "Waffle Floral".
    - Clicking Crimson adds `s=crimson` to the URL and sets `aria-checked="true"`. After 900 ms, a body pixel of the canvas has R greater than G and greater than B.
    - Esc closes the dialog, focus returns to the card, and `location.search == ""`.
  - **`sheet_deeplink`:**
    - `/catalogue?d=mat&s=maroon` opens "Bath Mats" with Maroon checked. Esc then closes it, keeps the path `/catalogue` and clears the search.
    - `?d=nope` opens no dialog and logs no console error.
    - `?d=robe&s=crimson` opens "Bath Robes" with no shade group.
  - **`sheet_nowebgl`:**
    - The init script makes `getContext("webgl")` return null.
    - Opening Peacock shows the base image (`naturalWidth > 0`).
    - Clicking Crimson changes the shade name to "Crimson", with no console error.
  - **`sheet_back`:** open Peacock, press `page.go_back()`. The dialog is closed and the path is still `/catalogue`.
- [ ] **Step 2: Run the checks and watch them fail.** Run `python3 /home/claude/qa/cat_e2e.py unveil_end unveil_reduced nav_rail sheet_flow sheet_deeplink sheet_nowebgl sheet_back`. Expected: FAIL.
- [ ] **Step 3: Implement.** Port the demo's `UNVEIL`, `Dye`, sheet code and nav code into the components above.
- [ ] **Step 4: Run every check again.** Run `npx tsc --noEmit && npx vitest run && bash /home/claude/qa/serve.sh && python3 /home/claude/qa/cat_e2e.py all`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: unveilings, sheet with live shades, deep links".

---

### Task 6: Sample slip with WhatsApp, copy and email

**Files:**
- Create: `components/catalogue/{useSlip.ts,SampleSlip.tsx}`
- Modify: `components/catalogue/CatalogueProvider.tsx` (slip state comes from `useSlip`), `Sheet.tsx` ("Add to sample slip")

**Interfaces:**
- **Consumes:** `parseSlip`, `slipText`, `waSlipLink`, `enquiryProduct`, `SLIP_KEY`, `SLIP_MAX` (Task 2); `EMAIL_RE` and `PHONE_RE` (`lib/mail.ts`).
- **Produces:** `useSlip(): Pick<CatalogueApi, "slip" | "addLine" | "removeLine" | "setQty">`. It reads the slip once on mount and writes after every change; both are wrapped in try/catch.

**Slip panel** (`role=dialog`, titled "Sample slip"):
- The header shows "Padmalaya Terryweaves, Solapur" and the date, with the stamp "For quotation".
- **Each line:** a 480 thumbnail, the name, the shade chip plus "Shade · sizes", a quantity input (`inputMode=numeric`, `maxLength` 12) and a remove button labelled "Remove <name>".
- **Empty slip:** "Your slip is empty".
- **Footer buttons:**
  - **Send on WhatsApp:** an `<a>` to `waSlipLink`.
  - **Email the list:** reveals the form, with name, company (optional), phone, email and a hidden `website` field.
  - **Copy the list.**
- **Email request:** POST `/api/enquiry` with:
  - `type: "order"`
  - `product: enquiryProduct(slip)`
  - `quantity: ""`
  - `message: slipText(slip)`
  - `website`
  - `startedAt`, recorded when the slip opens
- **Timing:** if fewer than 3.1 s have passed since `startedAt`, the send waits until 3.1 s.
- **Replies:**
  - `{ ok, preview }` → "Test run: this preview site doesn't send email."
  - `{ ok }` → "Sent. Your list is with our team, and a copy is on its way to <email>."
  - An error → the `error` text plus " Or send it on WhatsApp."
- Adding an item flies the thumbnail to the visible slip count, then bumps the count.

- [ ] **Step 1: Write the e2e checks** `slip_flow`, `slip_email` and `slip_corrupt`.
  - **`slip_flow`:**
    - Add Peacock (Crimson, 2754 and 3060), then Bath Mats.
    - The visible count is 2. The slip shows 2 lines, and the first has a chip with background `rgb(221, 45, 75)`.
    - Type quantity 500. The WhatsApp href, decoded, contains "Peacock terry towel, shade Crimson, sizes 2754, 3060, quantity 500".
    - After a reload, the count is still 2. Removing one leaves 1.
  - **`slip_email`:**
    - Submitting blank shows inline errors for name, phone and email.
    - A valid submit gets the dry-run reply, and the "Test run" text appears 3.1 s or more after the slip opened.
    - With `/api/enquiry` mocked to 502 `{error: "We couldn't send your enquiry just now."}`, that text shows, the slip keeps its 2 lines, and the WhatsApp link is still present.
  - **`slip_corrupt`:**
    - Set `localStorage["padmalaya-slip-v1"] = "{bad"` and reload. The count is 0, with no console error.
    - Set it to 40 valid lines. The count is 30.
- [ ] **Step 2: Run the checks and watch them fail.** Run `python3 /home/claude/qa/cat_e2e.py slip_flow slip_email slip_corrupt`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run every check.** Run the full build loop with `all`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: sample slip on WhatsApp and email".

---

### Task 7: Sizes-to-scale component

**Files:**
- Create: `components/catalogue/SizeScale.tsx`
- Modify: `components/catalogue/Chapter.tsx` (replace the placeholders)

**Interfaces:**
- **Consumes:** `layoutScale` (Task 3).
- **Produces:** `<SizeScale kind="terry" | "napkins" | "patta" />`.

**Rendering:**
- **Drawing:** an SVG with the twill patterns, the person, and one `g.cat-it` per piece.
- **Selection:** pieces are `tabindex=0` and `role=button`, with an aria label. Hovering, focusing or clicking one selects it.
- **Terry and napkins:** a table beside the drawing (`.cat-scale.is-tabbed`). The columns are Size, Inches (with cm under it) and GSM, plus Use for terry. Napkins have Size and Centimetres. Hovering or clicking a row selects it.
- **Patta:** a live read-out line, and unselected pieces dim to opacity .5.
- **Default selection:** 2754 for terry; otherwise the first size.
- **Layout updates:** a ResizeObserver recomputes the layout.

- [ ] **Step 1: Write the e2e check `scale_sync`.**
  - The terry table has 5 rows, and the "2754" row has `.is-on` by default.
  - Hovering the "3672" row gives `.is-on` to that row and to the matching `g.cat-it`.
  - The patta read-out starts with "18″ × 120″".
  - At 390 px, `.cat-scale .cat-fig` scrolls horizontally and the page itself does not.
- [ ] **Step 2: Run the check and watch it fail.** Run `python3 /home/claude/qa/cat_e2e.py scale_sync`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run every check.** Run the full build loop with `all`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: sizes drawn to scale".

---

### Task 8: Site-wide updates and the share image

**Files:**
- Modify:
  - `components/Header.tsx`
  - `components/Products.tsx`
  - `components/Footer.tsx`
- Create:
  - `app/catalogue/opengraph-image.jpg` (1200×630)
  - `app/catalogue/opengraph-image.alt.txt`

**Changes:**
- **Header links:** `/#range` "Products", `/catalogue` "Catalogue", `/#mill`, `/#process`, and the button `/#enquiry` "Get a quote". The brand links to `/`.
  - On `/catalogue`, the Catalogue link gets `aria-current="page"` (from `usePathname`).
- **Products specs:**

  | Product | Specs |
  |---|---|
  | Terry | `["Sizes", "1421 · 1938 · 2754 · 3060 · 3672"]` |
  | Napkins | `["Sizes", "12″ × 18″ · 14″ × 21″ · 19″ × 32″"]` |
  | Jacquard | `["Sizes", "6090 · 72100"]` |
  | Patta | the first spec becomes `["Sizes", "18″ × 120″ to 15′ × 10′"]` |

- **Products copy:**
  - The napkin description gains: "Also rolled into napkin bouquets for weddings, events and gifting."
  - The heading area gets the link `<a className="btn btn-quiet" href="/catalogue">Open the catalogue</a>`.
- **Footer tagline:** "Manufacturers &amp; traders of Terry Towels, Napkins, Bath Linen and Solapuri Chaddars".
- **Share image:** a still life composed in PIL from the 960 renders, on cotton with twill. Alt text: "Padmalaya catalogue: terry towels, napkins, napkin bouquets, bath linen and Solapuri chaddars".

- [ ] **Step 1: Write the e2e check `sitewide`.**
  - On both `/` and `/catalogue`, a header link named "Catalogue" points to `/catalogue`. On `/catalogue` it has `aria-current="page"`.
  - `/` shows the link "Open the catalogue", plus the texts "1421 · 1938 · 2754 · 3060 · 3672", "12″ × 18″ · 14″ × 21″ · 19″ × 32″" and "6090 · 72100".
  - The order form has a "Napkin bouquets" chip.
  - The footer contains "Bath Linen and Solapuri Chaddars".
  - `/catalogue` has an `og:image` that returns 200.
- [ ] **Step 2: Run the check and watch it fail.** Run `python3 /home/claude/qa/cat_e2e.py sitewide`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run every check.** Run the full build loop with `all`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Site: catalogue link, updated sizes, napkin bouquets".

---

### Task 9: Handover checks

- [ ] **Step 1: Run the full build loop.** `tsc`, `vitest`, `next build`, and `cat_e2e.py all`. Expected: every check PASSes, and the build is clean, with no warnings from our files.
- [ ] **Step 2: Take and review screenshots.** Use `cat_e2e.py shots`, at 1440 and 390, of:
  - each unveiling at start, middle and end;
  - the sheet in three shades for each dyeable kind;
  - the slip;
  - the reduced-motion view.

  Fix anything off, then rerun Step 1.
- [ ] **Step 3: Check keyboard use.** Tab through the cover, cards, sheet (shades, sizes, add, WhatsApp, close) and slip. The visible focus ring is the gold outline, and the focus order matches the visual order.
- [ ] **Step 4: Check the budgets.** Use Lighthouse on mobile against `next start`, or at least measure them.
  - The catalogue JS on top of the framework is 70 KB gz or less.
  - Images in the first viewport at 390 px total 400 KB or less.
  - Record the numbers in the handover message.
- [ ] **Step 5: Confirm the device state.** On the device, run `git log --oneline -9` and `git -c core.fileMode=false status --short`. The tree should be clean, and `main` should be ahead of `origin` by 4 + 8 commits.
