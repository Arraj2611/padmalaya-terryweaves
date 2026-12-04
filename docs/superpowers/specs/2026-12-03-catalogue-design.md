# Padmalaya Catalogue: design

Date: 3 Dec 2026 · Status: approved by Master on 4 Dec 2026, with the demo and the amendments in §17 · Route: `/catalogue`

## 1. Intent

Padmalaya now has a real product set: the named terry range, napkins, napkin bouquets, bath linen, and Jacquard and Patta chaddars. Each has Master's own renders, sizes, and the facts already printed on the posters and pamphlet. The website still shows the older drawn product rows.

The catalogue is where a buyer sees the whole range properly: every type, design, shade and size. It should feel like an experience and not a "casual dump", while staying fast and easy to use.

It also has a practical job: turning interest into a shortlist and a quote request.

## 2. Who it's for, and what success looks like

**Who:**
- Hotel, spa, salon and gym buyers
- Wholesalers and retailers
- Corporate and event gifting buyers
- Visitors at the Chennai fair who scan the QR on a poster or pamphlet. They are mostly on Android phones, on fair Wi-Fi or 4G.

**Success means a buyer can:**
- open the catalogue from a QR scan in under 2 seconds;
- understand the range in one scroll;
- open any design and see it in the shade they want;
- shortlist a few items and send them on WhatsApp in under a minute.

**Delight that never gets in the way:**
- every product type has its own unveiling, which plays once and is never repeated on the way back up;
- nothing blocks scrolling, and nothing has to be waited for.

## 3. Goals, non-goals, anti-goals

**Goals**
- One page, six chapters (product types), each with its own unveiling that echoes how that product is made or presented.
- Every design, style or format on a card. Tapping a card opens a sheet with:
  - the large render;
  - the pick glass (zoom);
  - shades;
  - sizes with GSM;
  - an "Add to sample slip" button.
- A shade guide for terry designs, napkins and bath mats. Tapping a shade dyes the product live.
- Sizes drawn to scale, so "3672" means something at a glance.
- A **sample slip** that collects the shortlist and sends it on WhatsApp or by email, through the site's existing `/api/enquiry`.
- Deep links (`/catalogue#terry`, `/catalogue?d=peacock&s=teal`) so the team can share a design on WhatsApp.
- Site-wide facts brought in line with the posters and pamphlet:
  - the 1938 size and the GSM ranges;
  - the napkin sizes;
  - the chaddar sizes;
  - napkin bouquets;
  - a "Catalogue" link in the header and on the landing page.

**Non-goals (this round)**
- Redrawing the landing page's "What we weave" rows with new thread-drawn renders and animations. Master has called this a separate job.
- Prices, a cart or checkout. This is a B2B enquiry flow.
- A CMS. The data lives in one typed file.

**Anti-goals (failure even if it "works")**
- Scroll-jacking, horizontal hijacking, or animations that must finish before you can read or tap.
- A grid of thumbnails with no story.
- Heavy 3D or video that stutters on a mid-range Android.
- Shades presented as exact when they are a guide.
- Anything that needs the user to learn how the page works.

## 4. Constraints

- **Codebase:** Next.js 16 (App Router), React 19, TypeScript, GSAP 3.15 (already a dependency), and plain CSS in `app/globals.css`. There is no Tailwind.
- **Existing tools to reuse:**
  - the canvas weaving engine (`lib/weave.ts`);
  - the shuttle reveal (`lib/reveal.ts`);
  - the pick glass (`lib/loupe.ts`);
  - `Reveal`, `OffscreenPause`, `Header`, `Footer` and `WhatsAppFloat`;
  - the site contact data (`lib/site.ts`);
  - the enquiry API.
- **Visual language already set:** cotton ground, indigo warp, gold zari weft, madder accent; Marcellus for display and Jost for body; twill texture; gold thread lines.
- **Images:** Master's renders are transparent PNGs, about 1,000–2,200 px. The 11 terry pairs come from a single grid render, so each pair is only about 360 px wide. That is fine on cards but soft in a large close-up (see §15).
- **Repo:** `deploy` on Master's machine; `main` is 4 commits ahead of GitHub. Commits are made in the repo with no co-author lines. Master pushes. The connected folder cannot delete files.
- **Device:** builds and previews run in the cloud workspace, and the finished files are copied into the repo.

## 5. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | **Scroll story with chapters.** One page with native scroll. Each product type is a chapter with a bespoke unveiling on first view, then cards, a detail sheet, and the sample slip. | The most build effort. It gives the best balance of wonder, speed, scanability, SEO and shareable links. | **Picked** |
| B | 3D showroom (three.js / R3F): walk through a sample room with products on shelves | Over 500 KB of JS and a WebGL scene, slow on fair phones, hard to scan. Flat renders look like cardboard cut-outs in 3D. | Rejected |
| C | Full-screen swipe lookbook, one slide per product, with scroll hijacked | Cinematic, but hijacked scrolling annoys people, comparing items is hard, and it is poor for accessibility | Rejected |
| D | Classic filterable grid, like an e-commerce product list | Easy to use, but it is exactly the "casual dump". Its useful parts (cards, quick scanning) live inside A. | Folded into A |

**Shade preview: picked a live WebGL dye.** Masks are made offline for each design, and a shader recolours the towel body while keeping its pile shading and white or zari motifs. A new shade wicks in from the hem like dye taking.

Pre-baking 12 pictures per design was rejected: it needs about 10 MB of images, the transitions are clumsy, and each design only gets 12 shades. Any design whose mask isn't clean shows shade chips without the live dye.

## 6. The experience

### 6.1 Cover: "The Sample Room"

In a Solapur mill, buyers sit in the sample room while bales are opened in front of them. The catalogue starts there.

```
┌──────────────────────────────────────────────────────────────┐
│ [header: Padmalaya · Home · Catalogue · Ordering · Get a quote] │
│                                                              │
│  CATALOGUE 2026–27                      (still life of renders:│
│  The Sample Room                          towel stack, bouquet, │
│  Every towel, napkin, bouquet and          napkin fan, chaddars,│
│  chaddar we make: every design, shade      drifting slightly    │
│  and size. Open a bale to begin.           with the pointer)    │
│                                                              │
│  [01 Terry Towels][02 Napkins][03 Bouquets][04 Bath][05 Jacq][06 Patta] │
│   11 designs       5 styles    4 formats    3 kinds 2 sizes  6 sizes │
└──────────────────────────────────────────────────────────────┘
```

- The six "bale" cards are woven labels, each tied with a gold thread.
- Tapping a bale card scrolls to its chapter.
- Each render in the still life also links to its chapter.
- On mobile, the bale cards become a horizontal snap row.

### 6.2 Getting around

- **Desktop:** a slim selvedge rail on the left lists the six chapters as notches and lights the current one.
- **Mobile:** a bottom bar carries the chapter pills and the sample-slip count. It hides while you scroll down and returns when you scroll up.
- The browser's Back button closes an open sheet before it leaves the page.

### 6.3 The six chapters and their unveilings

Each chapter opens with:
- a number;
- the name on a woven label;
- one line of copy;
- a row of key facts (sizes, GSM, shades, minimum order).

Then the unveiling plays once, when about 35% of the chapter is visible. It lasts at most about 1.4 s, uses only transforms, opacity and clips, and the content is fully readable even if it never plays.

1. **Terry Towels: the stack.**
   - Master's tower render builds up towel by towel. Each towel is one band of the same image, dropping into place with a soft settle, from the bottom to the top.
   - The design names are set beside the towels like entries in a ledger.
   - Then: "11 designs, every one in many shades". The grid holds 11 design cards plus a shade card. Each card shows the towel pair, the name and the pile (for example, *Peacock · feather motif*).
   - Below the grid sits the sizes-to-scale strip (§6.6).
2. **Napkins: the fan.**
   - Master's fanned-napkin render opens like a hand fan: a conic mask sweeps open from its base.
   - Below it are five style cards (Ribbed Shine, Zigzag Brick, Plain, Square, Embroidered) and the sizes 12″ × 18″, 14″ × 21″ and 19″ × 32″ drawn to scale.
3. **Napkin Bouquets: the gift.**
   - A satin ribbon draws across and unties, and the four bouquets bloom up one after another: Pastel Basket, Rose Cone, Bright Basket, Single Stems.
   - A glint of light sweeps across the cellophane.
   - Facts row: Logo print on request · Sold per piece · Minimum about 20 pieces, depending on the order · Weddings, events, corporate gifting.
4. **Bath Linen: the hotel room.**
   - The white robe, mat and towel set comes up out of a soft steam haze that clears, calm and spa-like.
   - Cards: Bath Robes (white, shawl collar, belted, patch pockets), Bath Mats (Greek-key border; the live dye shows the six shades), Bath Sets (the coloured set and the white set).
5. **Jacquard Chaddars: the loom.**
   - The chaddar is woven onto the page pass by pass, with the shuttle running, using the site's own shuttle reveal.
   - Facts: 6090 · 72100, woven-in motifs, SOLAPUR border.
6. **Patta Chaddars: the stripes.**
   - The picture arrives as weft bands sliding in from alternate sides, each band led by a stripe colour, then settles.
   - Facts: six sizes, bright colours only, two styles (all-over stripes; solid body with border bands), knotted tassels.
   - The Solapuri pair render (Jacquard with Patta) closes the chaddar chapters.

### 6.4 The design sheet

Tapping any card opens the sheet. The card's picture flies into the sheet using the View Transitions API, with a GSAP Flip fallback.

```
┌─────────────────────────────── sheet ───────────────────────────┐
│  ‹ Leaf Panel                     Terry Towels · 05 of 11      ✕ │
│  ┌───────────────────────┐   Monogram                            │
│  │                       │   Diagonal-rib body, candy-stripe band │
│  │   [dye canvas, with   │   with a large shiny letter.           │
│  │    the pick glass]    │                                        │
│  │                       │   SHADE  ◆◆◆◆◆◆  ◆◆◆◆◆◆  Peacock        │
│  └───────────────────────┘   SIZES  [1421][1938][2754][3060][3672] │
│                              27″ × 54″ · 69 × 137 cm · 250–350 GSM │
│                              [ Add to sample slip ]  [WhatsApp] ↗ │
│  Shades are a guide; we match your sample or our dye card.       │
└──────────────────────────────────────────────────────────── › ──┘
```

- **Desktop:** a large right-hand panel.
- **Mobile:** a bottom sheet that closes with a drag down. Swipe left and right to move between designs.
- **Keyboard:** ← and → move between designs, and Esc closes. Focus stays inside the sheet.
- The URL updates (`?d=monogram&s=peacock`), so the view can be shared.

### 6.5 The shade guide (the signature interaction)

- There are 12 shades, sampled from Master's palette render: Rose `#E3316C`, Crimson `#DD2D4B`, Coral `#E96546`, Saffron `#EC8204`, Mustard `#C49D13`, Sunflower `#F0C405`, Leaf `#53973B`, Jade `#51BB8D`, Peacock `#0299B4`, Azure `#1887C5`, Royal `#3E5EAA` and Plum `#653F6E`.
- Each shade is a chip with a pinked (zigzag-cut) edge, like a cutting from a swatch book.
- Picking a shade dyes the pair in about 0.7 s. The new colour wicks up from the hem along a fibrous front. The pile shading, the white bands and the zari stay as they are.
- The "Real" chip shows the render exactly as it is.
- Under the chips: "Shades are a guide; final shades match your sample or our dye card."

### 6.6 Sizes to scale

Each item is drawn as a twill-textured outline at true relative scale. Hover or tap it to see the code, inches, cm, GSM and its usual use.

- **Terry:** 1421, 1938, 2754, 3060 and 3672. The names for the usual uses (hand, gym, bath, large bath, bath sheet) are my call (§16).
- **Napkins:** the three napkin sizes.
- **Patta:** the six sizes, shown against a 170 cm figure. A 15′ × 10′ chaddar is room-sized, and the drawing should show that.

### 6.7 The sample slip

The slip is styled like a mill's sample docket (lined paper, a stamped header, and the gold Padmalaya mark).

- **Opening it:** a pill with a count, bottom right, or inside the mobile bottom bar.
- **Each line:** a thumbnail, the item, the shade, the sizes, and an optional quantity.
- **Sending it:**
  - **WhatsApp:** the whole list is pre-written into the message.
  - **Email:** an inline form (name, company, phone, email) posts to `/api/enquiry` with type `order` and the list as the message. The existing spam traps and dry-run behaviour stay as they are.
  - **Copy list.**
- The slip is kept in the browser's local storage, guarded, so the shortlist survives a reload.

### 6.8 Close

"Didn't see your design? We weave to order: your size, GSM, shades, logo and packing." The buttons are WhatsApp and Get a quote, followed by the shared footer.

## 7. Content and data

All of it lives in one typed file, `lib/catalogue.ts`: chapters, then items, each with:
- id and name;
- the pile or style line and the description;
- image set and alt text;
- the colours in the render;
- whether it can be dyed;
- sizes, with inches, cm and GSM;
- uses and notes.

The facts come from the posters and pamphlet as approved on 3 Dec:
- **Terry:** the 11 named designs and their descriptions; 1421, 1938, 2754, 3060 and 3672 with their GSM ranges.
- **Napkins:** 5 styles; 12″ × 18″, 14″ × 21″, 19″ × 32″.
- **Bouquets:** 4 formats; logo print; sold per piece; minimum about 20.
- **Bath:** robes, mats in six shades, sets.
- **Jacquard:** 6090 · 72100.
- **Patta:** the six sizes; bright colours only.

## 8. Visual system

- **Kept:** the site's palette and type.
- **Added:**
  - **Woven labels** for chapter and product names: a cloth tag with a folded end and a tiny twill texture.
  - **Pinked swatches** for the shades.
  - **A gold thread** that runs down the page as a selvedge (the chapter rail).
  - **Chapter numbers** set large in Marcellus.
- **Backgrounds** vary by chapter, a small step each time so the chapters stay distinct:
  - cotton for terry;
  - pale shell for bouquets;
  - cool white for bath;
  - deep indigo for the Jacquard and Patta chapters, so the chaddars glow as they do on the posters.
- **Product cut-outs** sit on soft, indigo-tinted contact shadows made for light grounds. The navy-tuned poster shadows are not reused.

## 9. Motion principles

- **Meaning:** every unveiling mirrors the craft (stacking, fanning, blooming, steaming, weaving, striping).
- **Restraint:** each plays once per visit, takes at most about 1.4 s, and can be scrolled past. Hover motion is small (a lift of 2–4 px, a gold underline).
- **Physics:** easing is `expo.out` or `cubic-bezier(.2,.8,.2,1)`. Towels settle with a slight squash and stretch. Nothing bounces.
- **Respect:** `prefers-reduced-motion` shows the final state at once. Canvas and WebGL pause off-screen (the existing `OffscreenPause` pattern).

## 10. Architecture

```
app/catalogue/page.tsx          server component: metadata, JSON-LD (ItemList), static render of all content
app/catalogue/catalogue.css     page styles (scoped .cat-* classes)
lib/catalogue.ts                the data
lib/dye.ts                      WebGL2 dye renderer (~200 lines, no library), with a 2D-canvas fallback
components/catalogue/
  CatalogueHero.tsx  ChapterRail.tsx  Chapter.tsx  ItemCard.tsx  Sheet.tsx
  ShadeChips.tsx  SizeScale.tsx  SampleSlip.tsx  useSlip.ts
  unveil/StackUnveil.tsx FanUnveil.tsx BloomUnveil.tsx SteamUnveil.tsx LoomUnveil.tsx StripeUnveil.tsx
public/catalogue/…              AVIF + WebP images at 480/960/1440 widths, dye maps (PNG)
```

- The page is server-rendered static HTML with all text present, so it is SEO-friendly and readable without JS. Client islands add the motion and the sheet.
- GSAP drives the timelines (it is already installed). IntersectionObserver triggers them, which is lighter than ScrollTrigger.
- `document.startViewTransition` handles the card-to-sheet move, with a GSAP Flip fallback.
- There is no new runtime dependency beyond GSAP's bundled Flip.

## 11. Image pipeline

A script in the cloud workspace prepares the images:
1. Trim each render to its alpha.
2. Add a light-ground contact shadow.
3. Export AVIF and WebP at 480, 960 and 1440 px, never upscaling past the source.
4. Slice the tower into 11 bands for the stack.
5. Build the dye maps: towel-body mask, shading and motif protection, one per dyeable item.

Every map is checked by eye on 3–4 shades before it ships.

## 12. Performance, accessibility, SEO

- **Budget:**
  - Catalogue JavaScript on top of the framework: 70 KB gz or less (GSAP is about 25 KB of that).
  - Images in the first viewport: 400 KB or less.
  - LCP under 2.0 s on a mid-range Android over 4G.
  - CLS about 0, because image boxes reserve their space.
- **Accessibility:**
  - one h2 per chapter;
  - cards are buttons;
  - the sheet is a modal dialog with a focus trap;
  - shade chips are labelled radio buttons;
  - alt text comes from the renders;
  - text meets AA contrast on every chapter ground.
- **SEO:**
  - the page title and description name all six product types;
  - JSON-LD ItemList of the designs;
  - an OG image composed from the renders.

## 13. Site-wide updates

- **Header:** a "Catalogue" link. Anchor links work from either page (`/#range`).
- **Landing, "What we weave":**
  - an "Open the catalogue" call to action;
  - specs updated to 1421 · 1938 · 2754 · 3060 · 3672 with GSM to spec;
  - napkin sizes 12″ × 18″ · 14″ × 21″ · 19″ × 32″;
  - Jacquard 6090 · 72100;
  - the Patta sizes;
  - a one-line mention of napkin bouquets.
- **Order form:** a product chip for "Napkin bouquets". The email templates pick it up automatically.
- **Footer tagline:** terry towels, napkins, bath linen and Solapuri chaddars.

## 14. Checks before handover

- `tsc` and `next build` pass, with no console errors.
- Screenshots at 1440 and 390 width:
  - every unveiling at start, middle and end;
  - the sheet;
  - 3 shades on every dyeable item;
  - the sample slip.
- Reduced-motion pass.
- Keyboard pass.
- Deep links open the right sheet and shade.
- The WhatsApp text reads well.
- An email dry-run returns OK.
- A rough Lighthouse run on mobile.

## 15. Left to the builder or for later

- **Sharper renders.** Crisper close-ups need individual renders of each terry design, at about 1,500 px per towel pair. The current pairs are cut from one grid at about 360 px. The new renders can be swapped in with no code change.
- **Landing redraw.** "What we weave" with new renders and animations is the next phase.
- **Later ideas:** a printable PDF of the catalogue for email, and a Marathi or Tamil toggle.

## 16. Calls made (for Master to check)

1. **Page title and theme.** "Catalogue" in the nav; "The Sample Room" as the cover headline.
2. **Old terry families.** Bead border, Pinstripe, Hotel and the rest stay on the landing page only. The catalogue shows the 11 named designs that have Master's renders.
3. **Usual-use names for the terry sizes.** 1421 hand/face, 1938 gym/hand, 2754 bath, 3060 large bath, 3672 bath sheet.
4. **Bouquet format names.** Pastel Basket, Rose Cone, Bright Basket, Single Stems.
5. **Shade names.** The 12 above.
6. **Bouquet minimum order.** The site says "minimum about 20 pieces, depending on the order". The web is easy to change; the posters and pamphlet stay as they are.
7. **Shade preview labelling.** Every live dye is labelled as a guide.
8. **Title Case on the catalogue.** Used for product and design names and headings; descriptions stay in normal sentence case.

## 17. Amendments agreed with the demo (4 Dec 2026)

Master approved this design together with the demo (artifact https://claude.ai/artifact/95x85WXbt8Dp25EdrtZg6U). Where the two differ, the demo and this section win.

1. **Copy.** Only claims Master has confirmed:
   - Never "quote within a day", "sample photo first", "our dye card", "from one mill", "can't fade", "hard-wearing", "steady on repeat orders" or "packed together".
   - Chaddars and bouquets are bought in, so the page says we offer or supply them. Only terry says "woven on our own looms".
   - The cover reads "Walk through our sample room: every towel, napkin, bouquet and chaddar we offer, in each design, shade and size. Open a bale to begin."
   - The close reads "Our towels are woven to your spec. Send the size, GSM, shades, logo and packing, or a sample to match, and we will send you a quote."
   - The shade note reads "Colours on screen are a guide only."
   - The first shade chip is called "As shown" (the mat's is "Royal blue"), not "Real".
2. **Layout.**
   - The bale cards form a 3 × 2 grid on desktop.
   - The napkin style cards and the bath cards sit in the right-hand column beside their pictures; there is no second grid below.
   - Sizes to scale show a size table beside the drawing for terry and napkins. Patta keeps the full-width drawing with a read-out line.
3. **Bouquets.** The bloom keeps the demo timing (about 2.4 s). The ribbon is tied across the middle of the bouquets, then unties.
4. **Builder's calls.**
   - **Images:** WebP only, at 480 and 960 px wide, never upscaled. AVIF was dropped: decoding it is heavier on mid-range Android, and the 480 px WebP set meets the first-view budget.
   - **Card-to-sheet move:** a GSAP flyer (a FLIP of the card image) instead of View Transitions. The dye canvas loads asynchronously, so a view-transition snapshot would morph into an empty box.
   - **Dye:** WebGL1, for the widest phone support. With no WebGL, the sheet shows the render as it is; the shade chips still work and the chosen shade is still recorded in the slip.
   - **Pick glass:** the site's own `lib/loupe.ts`, widened to read the dye canvas.

## 18. Jacquard unveiling, redone (4 Dec 2026)

Master didn't like how the shuttle unveiling looked: "it doesn't look good". He picked the "design chart becomes cloth" option over "threads settle" and "lift and sheen".

**The design**
- The chaddar first appears as its Jacquard design chart: squares in the cloth's own colours, on a fine gold grid drawn only over the cloth, with a heavier rule every 8 squares, as on point paper.
- As on point paper, each square is one flat colour, ground or figure: the cloth's own maroon, green, royal blue or cream, never an in-between shade. A square that is mostly ground takes the ground colour, and one that is mostly motif takes the cream. Shadow squares (folds, gaps) are left empty.
- The squares sharpen in four quick steps (24, 12, 6, 3 px; about 0.17 s each) as the grid fades.
- The real render then cross-fades in, and a warm gold sheen passes once over the motifs, masked to the cloth. The whole thing takes about 1.2 s.
- The shuttle and the line-by-line weave are removed.
- The copy beside it changes to match: "From the design chart to the cloth".
