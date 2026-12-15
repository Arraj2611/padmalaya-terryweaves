// The catalogue's range: chapters, designs, shades and sizes. Facts match the posters and pamphlet
// (approved 3 Dec 2026); copy follows the approved demo (spec §17).
import type { PRODUCTS } from "./site";

export type Shade = readonly [name: string, hex: string];
/** A size as shown on a sheet's size buttons. */
export type SizeChip = { code: string; inch?: string; cm?: string; gsm?: string; use?: string };
/** A size that can also be drawn to scale. */
export type SizeRow = SizeChip & { inch: string; cm: string; w: number; h: number };
export type Kind = "terry" | "napkins" | "bouquets" | "bath" | "jacquard" | "patta";
export type Product = (typeof PRODUCTS)[number];
export type Item = {
  id: string; kind: Kind; name: string; pile: string; desc: string; note?: string;
  img: string; w: number; h: number; alt: string;
  /** The cloth's own two colours, measured from its picture. */
  real?: readonly [string, string]; realName?: string;
  /** Yarns that stay as they are whatever the shade: motif, stripes. */
  yarns?: readonly Shade[];
  map?: string; L?: readonly number[];
  /** Set when the item has a yarn map: threads across the picture, and how tousled its loops are. */
  yarn?: { grid: number; wild: number };
  shades?: readonly Shade[]; sizes?: readonly SizeChip[]; sizesText?: string;
  product: Product;
};
export type Chapter = {
  id: Kind; n: number; title: string; tag: string; lead: string;
  facts: readonly (readonly [string, string])[]; items: readonly Item[];
  tone: "cotton" | "paper" | "shell" | "mist" | "deep";
};

export const SHADES: readonly Shade[] = [
  ["Rose", "#E3316C"], ["Crimson", "#DD2D4B"], ["Coral", "#E96546"], ["Saffron", "#EC8204"],
  ["Mustard", "#C49D13"], ["Sunflower", "#F0C405"], ["Leaf", "#53973B"], ["Jade", "#51BB8D"],
  ["Peacock", "#0299B4"], ["Azure", "#1887C5"], ["Royal", "#3E5EAA"], ["Plum", "#653F6E"],
];
export const MAT_SHADES: readonly Shade[] = [["Beige", "#CDB592"], ["White", "#F1F0EC"], ["Brown", "#6E4A33"], ["Maroon", "#7C1F35"], ["Charcoal", "#3E424B"]];

export const TERRY_SIZES: readonly SizeRow[] = [
  { code: "1421", inch: "14″ × 21″", cm: "36 × 53 cm", gsm: "50–130 GSM", use: "Napkin and hand", w: 36, h: 53 },
  { code: "1938", inch: "19″ × 38″", cm: "48 × 97 cm", gsm: "90–150 GSM", use: "Hand and gym", w: 48, h: 97 },
  { code: "2754", inch: "27″ × 54″", cm: "69 × 137 cm", gsm: "250–350 GSM", use: "Bath", w: 69, h: 137 },
  { code: "3060", inch: "30″ × 60″", cm: "76 × 152 cm", gsm: "300–600 GSM", use: "Large bath", w: 76, h: 152 },
  { code: "3672", inch: "36″ × 72″", cm: "91 × 183 cm", gsm: "450–750 GSM", use: "Bath sheet", w: 91, h: 183 },
];
export const NAPKIN_SIZES: readonly SizeRow[] = [
  { code: "12″ × 18″", inch: "12″ × 18″", cm: "30 × 46 cm", w: 30, h: 46 },
  { code: "14″ × 21″", inch: "14″ × 21″", cm: "36 × 53 cm", w: 36, h: 53 },
  { code: "19″ × 32″", inch: "19″ × 32″", cm: "48 × 81 cm", w: 48, h: 81 },
];
export const PATTA_SIZES: readonly SizeRow[] = [
  { code: "18″ × 120″", inch: "1½′ × 10′", cm: "46 × 305 cm", w: 46, h: 305 },
  { code: "36″ × 72″", inch: "3′ × 6′", cm: "91 × 183 cm", w: 91, h: 183 },
  { code: "60″ × 90″", inch: "5′ × 7½′", cm: "152 × 229 cm", w: 152, h: 229 },
  { code: "8′ × 10′", inch: "96″ × 120″", cm: "244 × 305 cm", w: 244, h: 305 },
  { code: "10′ × 10′", inch: "120″ × 120″", cm: "305 × 305 cm", w: 305, h: 305 },
  { code: "15′ × 10′", inch: "180″ × 120″", cm: "457 × 305 cm", w: 457, h: 305 },
];

const WILD: Record<string, number> = { "crinkle-diamond": 2.4, monogram: 1.8, "satin-tile": 1, "waffle-floral": 0.8, "ribbed-shine": 0.7 };
const yarn = (grid: number, id = "") => ({ grid, wild: WILD[id] ?? 1.3 });

type Real = readonly [string, string];
const T = (id: string, name: string, pile: string, desc: string, w: number, h: number, L: readonly number[], real: Real): Item => ({
  id, kind: "terry", name, pile, desc, img: `t-${id}`, map: `m-${id}`, yarn: yarn(165, id), w, h, L, real, alt: `${name} terry towels, ${pile.toLowerCase()}`,
  shades: SHADES, sizes: TERRY_SIZES, product: "Terry towels",
});
const N = (id: string, file: string, name: string, pile: string, desc: string, w: number, h: number, L: readonly number[], real: Real): Item => ({
  id, kind: "napkins", name, pile, desc, img: `n-${file}`, map: `m-${file}`, yarn: yarn(150, file), w, h, L, real, alt: `${name} napkins, ${pile.toLowerCase()}`,
  shades: SHADES, sizes: NAPKIN_SIZES, product: "Napkins",
});
const BOUQUET_NOTE = "Logo print on request. Sold per piece, with a minimum of about 20 pieces depending on the order.";
const B = (id: string, name: string, pile: string, desc: string, w: number, h: number): Item => ({
  id, kind: "bouquets", name, pile, desc, img: `b-${id}`, w, h, alt: `${name}: ${desc}`, note: BOUQUET_NOTE,
  sizesText: "Per piece, minimum about 20", product: "Napkin bouquets",
});

const TERRY: Item[] = [
  T("velour-bloom", "Velour Bloom", "Sheared velour", "Sheared velour with tone-on-tone flowers, finished with a shiny Jacquard border in Daisy, Diamond or Rose.", 397, 349, [0.4711, 0.362], ["#67A038", "#D52963"]),
  T("peacock", "Peacock", "Feather motif", "A white peacock-feather paisley woven on a band of shiny stripes.", 399, 348, [0.4484, 0.665], ["#2F91C9", "#E2B01F"]),
  T("waffle-floral", "Waffle Floral", "Waffle pile", "Waffle-check pile with a shiny floral scroll band between double rows of white beads.", 397, 349, [0.4569, 0.5843], ["#CE4974", "#D68A27"]),
  T("leaf-panel", "Leaf Panel", "Leaf spray", "A pale panel of leaf sprays in the towel's own colour, outlined in maroon.", 397, 349, [0.467, 0.4313], ["#DB5643", "#268FCA"]),
  T("monogram", "Monogram", "Letter band", "A diagonal-rib body with a maroon-and-white candy-stripe band carrying a large shiny letter.", 395, 339, [0.444, 0.573], ["#52994B", "#E18820"]),
  T("crinkle-diamond", "Crinkle Diamond", "Crinkle pile", "Crinkled pile with shiny rib lines and a band of stacked diamonds.", 397, 338, [0.41, 0.7179], ["#DA367B", "#E5C222"]),
  T("madras-check", "Madras Check", "Windowpane", "Velour with a windowpane of red triple lines and white single lines.", 395, 337, [0.6725, 0.4197], ["#ECAA38", "#1F85D0"]),
  T("zigzag-brick", "Zigzag Brick", "Velour texture", "Sheared zigzags, a plain band between two shiny lines, and brick blocks at the end.", 392, 338, [0.4151, 0.7166], ["#DE432F", "#E6C517"]),
  T("satin-tile", "Satin Tile", "Shiny squares", "A grid of shiny squares between two ladder strips.", 398, 353, [0.3751, 0.5965], ["#D82A62", "#5AC492"]),
  T("satin-arrow", "Satin Arrow", "Arrow stripes", "Four shiny arrow-weave stripes across the end.", 401, 352, [0.4744, 0.4625], ["#E0573E", "#3293CE"]),
  T("ladder-pique", "Ladder Piqué", "Piqué band", "A diamond-texture band between two openwork ladder lines, with a shiny hem.", 401, 353, [0.7163, 0.4251], ["#E8C515", "#268CC8"]),
];
const NAPKINS: Item[] = [
  N("ribbed-shine", "ribbed-shine", "Ribbed Shine", "Pile ribs", "Pile ribs with fine shiny lines running through them.", 498, 418, [0.4403, 0.5876], ["#DA3269", "#EA7A25"]),
  N("zigzag-napkin", "zigzag-brick-napkin", "Zigzag Brick", "Sheared chevrons", "Sheared chevrons and a brick band, the napkin cousin of our Zigzag Brick towel.", 493, 419, [0.3402, 0.7399], ["#126CC8", "#F3C50E"]),
  N("plain", "plain", "Plain", "Solid, pinstriped", "A bright solid with white pinstripe bands and a twill hem.", 477, 420, [0.3646, 0.681], ["#DF1F66", "#F0AE11"]),
  N("square", "square", "Square", "Raised blocks", "Raised three-bar blocks set in a checker.", 503, 420, [0.5446, 0.4555], ["#EB7223", "#44A43F"]),
  N("embroidered", "embroidered", "Embroidered", "Daisy chain", "Tonal stripes with an embroidered daisy chain.", 504, 424, [0.6723, 0.5864], ["#E6AE19", "#46B8E4"]),
];
const BOUQUETS: Item[] = [
  B("pastel", "Pastel Basket", "Roses and lilies", "Napkin roses and napkin lilies with pearl centres, in pastel shades, wrapped in cellophane in a wicker basket.", 928, 1124),
  B("cone", "Rose Cone", "Nine roses", "Nine napkin roses with baby’s breath in a woven cone, finished with a satin bow and a flower.", 814, 1124),
  B("bright", "Bright Basket", "Eight roses", "Eight bright napkin roses wrapped in pink net, in a wicker basket with a satin bow.", 1050, 1124),
  B("stems", "Single Stems", "One rose each", "Single napkin roses on green stems, each in its own cellophane sleeve with a bow. For guests, one by one.", 954, 1124),
];
export const ROBE_SHADES: readonly Shade[] = [["Cream", "#EADBBE"]];
const R = (id: string, name: string, pile: string, desc: string, L: number, alt: string): Item => ({
  id, kind: "bath", name, pile, desc, img: id, map: `m-${id}`, yarn: yarn(239), w: 1180, h: 2000, L: [L], alt,
  real: ["#F1F0EC", "#F1F0EC"], realName: "White", shades: ROBE_SHADES, sizesText: "Sizes to order", product: "Bath robes",
});
const BATH: Item[] = [
  R("robe", "Terry Robe", "Looped terry", "Classic looped terry, with a shawl collar, a tied belt and two patch pockets.", 0.9084, "A white looped terry bath robe on a wooden hanger, beside a swatch of its cloth"),
  R("robe-waffle", "Waffle Robe", "Waffle weave", "A raised honeycomb weave, with a shawl collar, a tied belt and two patch pockets.", 0.9095, "A white waffle-weave bath robe on a wooden hanger, beside a swatch of its cloth"),
  R("robe-sheared", "Sheared Robe", "Sheared terry", "Terry with its loops cut for a smooth, velvety face, with a shawl collar, a tied belt and two patch pockets.", 0.9095, "A white sheared terry bath robe on a wooden hanger, beside a swatch of its cloth"),
  { id: "mat", kind: "bath", name: "Bath Mats", pile: "Greek-key border", desc: "Terry bath mats with a Greek-key border, for hotel bathrooms. Shown in royal blue; try the other five shades.", img: "mat", map: "m-mat", w: 894, h: 1034, yarn: yarn(210), L: [0.2602], real: ["#1E45C3", "#1E45C3"], realName: "Royal blue", alt: "A royal blue terry bath mat with a Greek-key border", shades: MAT_SHADES, sizesText: "Sizes to order", product: "Bath mats" },
  { id: "sets", kind: "bath", name: "Bath Sets", pile: "Robe, mat and towels", desc: "A robe, a mat and matching towels as one set, for hotel rooms, spas and salons.", img: "bath-set", map: "m-bath-set", yarn: yarn(260), w: 889, h: 1124, alt: "A bath set: a white robe, a blue Greek-key bath mat and two folded towels", sizesText: "Towels in 2754, 3060 and 3672", product: "More than one" },
];
const JACQUARD: Item = {
  id: "jacquard", kind: "jacquard", name: "Jacquard Chaddars", pile: "Woven-in motifs",
  desc: "Bedsheets with the design woven into the cloth on Jacquard looms, so the pattern can’t crack or peel. SOLAPUR woven into the border, knotted tassels at both ends.",
  img: "jacquard", map: "m-jacquard", yarn: yarn(260), w: 867, h: 962, alt: "Three folded Jacquard chaddars with tassels: royal blue with cream flowers and a woven SOLAPUR border in front, maroon and green behind",
  sizes: [{ code: "6090" }, { code: "72100" }], product: "Jacquard chaddars",
};
const PATTA: Item = {
  id: "patta", kind: "patta", name: "Patta Chaddars", pile: "Stripes",
  desc: "Plain-woven, heavy cotton chaddars in deep, earthy stripes: all-over bands with mustard pinstripes, or a solid body with a striped band near each end.",
  img: "patta", map: "m-patta", yarn: yarn(260), w: 960, h: 1059, alt: "Three folded patta chaddars with knotted multicolour tassels: maroon with a striped band in front, rust and all-over stripes behind",
  sizes: PATTA_SIZES, product: "Patta chaddars",
};

const GROUNDS = {
  royal: ["Royal Blue", "#1F45C8"], maroon: ["Maroon", "#A81E3E"], green: ["Green", "#15803F"], red: ["Red", "#D3161F"], indigo: ["Indigo", "#2E3192"],
} as const satisfies Record<string, Shade>;
const J = (id: string, name: string, pile: string, desc: string, L: number, ground: Shade, motif: string, shades: readonly Shade[], alt: string): Item => ({
  id: `jacquard-${id}`, kind: "jacquard", name, pile, desc, img: `j-${id}`, map: `m-j-${id}`, yarn: yarn(230), w: 960, h: 1000, L: [L],
  real: [ground[1], motif], realName: ground[0], yarns: [[motif === "#FFB02E" ? "Golden Orange" : "Cream", motif]], shades, alt, sizes: JACQUARD.sizes, product: "Jacquard chaddars",
});
const JACQUARDS: Item[] = [
  J("lattice", "Flower Lattice", "Flowers in a diamond trellis", "Eight-petal flowers set in a trellis of leaves and diamonds, with SOLAPUR woven into the border.", 0.2846, GROUNDS.royal, "#F3E4C6",
    [GROUNDS.maroon, GROUNDS.red, GROUNDS.green, GROUNDS.indigo], "A folded Jacquard chaddar in royal blue with cream flowers in a diamond trellis and a woven SOLAPUR border"),
  J("heart", "Heart & Flower", "Hearts between diamond bands", "A row of large hearts, each holding a flower, between bands of small diamonds.", 0.2938, GROUNDS.maroon, "#F3E4C6",
    [GROUNDS.red, GROUNDS.royal, GROUNDS.green, GROUNDS.indigo], "A folded Jacquard chaddar in maroon with cream hearts and flowers between diamond bands"),
  J("vine", "Flower Vine", "Four-petal flowers on scrolls", "Four-petal flowers joined by curling vines, above bands of peaks and diamonds.", 0.3474, GROUNDS.green, "#F3E4C6",
    [GROUNDS.maroon, GROUNDS.royal, GROUNDS.red, GROUNDS.indigo], "A folded Jacquard chaddar in green with cream four-petal flowers joined by vines"),
  J("diamond", "Diamond", "Nested diamonds", "Diamonds within diamonds from edge to edge in golden orange, with SOLAPUR woven into the border.", 0.3119, GROUNDS.red, "#FFB02E",
    [GROUNDS.maroon, GROUNDS.royal, GROUNDS.green, GROUNDS.indigo], "A folded Jacquard chaddar in red with golden nested diamonds and a woven SOLAPUR border"),
];
const P = (id: string, name: string, pile: string, desc: string, real: Real, extra: Partial<Item> = {}): Item => ({
  id: `patta-${id}`, kind: "patta", name, pile, desc, img: `p-${id}`, map: `m-p-${id}`, yarn: yarn(230), w: 960, h: 1034, real,
  alt: `A folded patta chaddar with knotted tassels: ${name}`, sizes: PATTA_SIZES, product: "Patta chaddars", ...extra,
});
/** Patta is everyday and floor cloth: deep, earthy shades only. No sky blue, teal, pink or light green (Master, 15 Dec 2026). */
const PATTA_GROUNDS: readonly Shade[] = [["Rust", "#A0421A"], ["Navy", "#1B2F6B"], ["Bottle Green", "#0C3B2A"]];
const Y = {
  mustard: ["Mustard", "#D4981F"], red: ["Brick Red", "#9C201C"], plum: ["Plum", "#51205F"], magenta: ["Deep Magenta", "#9C1B55"],
  navy: ["Navy", "#1B2F6B"], rust: ["Rust", "#AE4F19"], green: ["Bottle Green", "#0C3B2A"], maroon: ["Maroon", "#7F1831"],
} as const satisfies Record<string, Shade>;
const PATTAS: Item[] = [
  P("border", "Border Band", "Solid body, striped band", "One deep colour from edge to edge, with a band of mustard, navy, red and bottle green stripes near each end.", ["#7F1831", "#D4981F"],
    { L: [0.2261], realName: "Maroon", shades: PATTA_GROUNDS, yarns: [Y.mustard, Y.navy, Y.red, Y.green] }),
  P("rainbow", "Rainbow Stripe", "All-over stripes", "Mustard, brick red, plum, deep magenta, navy, rust and bottle green bands, with thin mustard pinstripes between them.", ["#9C1B55", "#1B2F6B"], { yarns: [Y.mustard, Y.red, Y.plum, Y.magenta, Y.navy, Y.rust, Y.green] }),
  P("market", "Market Stripe", "All-over stripes", "Wide brick red, plum, rust, navy, bottle green and mustard bands, with thin mustard pinstripes between them.", ["#9C201C", "#51205F"], { yarns: [Y.red, Y.plum, Y.rust, Y.navy, Y.green, Y.mustard] }),
  P("sunset", "Sunset Stripe", "All-over stripes", "Rust, maroon, mustard, plum and brick red bands, with thin mustard pinstripes between them.", ["#AE4F19", "#7F1831"], { yarns: [Y.rust, Y.maroon, Y.mustard, Y.plum, Y.red] }),
  P("navy", "Navy Stripe", "All-over stripes", "Navy and maroon bands with mustard and rust, and thin mustard pinstripes between them.", ["#1B2F6B", "#7F1831"], { yarns: [Y.navy, Y.maroon, Y.mustard, Y.rust] }),
  P("redgreen", "Red & Green Stripe", "All-over stripes", "Brick red and bottle green bands with mustard and rust, and thin mustard pinstripes between them.", ["#9C201C", "#0C3B2A"], { yarns: [Y.red, Y.green, Y.mustard, Y.rust, Y.navy] }),
];

export const CHAPTERS: readonly Chapter[] = [
  { id: "terry", n: 1, title: "Terry Towels", tag: "Bale 1 of 6 · woven on our own looms", tone: "cotton", items: TERRY,
    lead: "Eleven designs in sheared velour, waffle, crinkle and piqué piles with shiny Jacquard borders, in the shades below or in yours.",
    facts: [["Sizes", "1421 · 1938 · 2754 · 3060 · 3672"], ["Weight", "50 to 750 GSM, to your spec"], ["Shades", "12 shown here, or your own"]] },
  { id: "napkins", n: 2, title: "Napkins", tag: "Bale 2 of 6 · small terry, big orders", tone: "paper", items: NAPKINS,
    lead: "For salons, kitchens, hotels, gyms and gifting, in five styles and three sizes.",
    facts: [["Sizes", "12″ × 18″ · 14″ × 21″ · 19″ × 32″"], ["Styles", "Ribbed, zigzag, plain, square, embroidered"], ["Shades", "12 shown here, or your own"]] },
  { id: "bouquets", n: 3, title: "Napkin Bouquets", tag: "Bale 3 of 6 · a gift that is still useful next week", tone: "shell", items: BOUQUETS,
    lead: "Napkins rolled into roses and wrapped as bouquets for weddings, events, felicitations and corporate gifting.",
    facts: [["Formats", "Baskets, cones and single stems"], ["Branding", "Logo print on request"], ["Orders", "Per piece, minimum about 20, by order type"]] },
  { id: "bath", n: 4, title: "Bath Linen", tag: "Bale 4 of 6 · for hotels, spas and salons", tone: "mist", items: BATH,
    lead: "Robes in terry, waffle and sheared terry, Greek-key bath mats, and sets matched with our towels.",
    facts: [["Robes", "Terry, waffle or sheared; white or cream"], ["Mats", "Greek-key border, six shades"], ["Sets", "Towels, robe and mat as one set"]] },
  { id: "jacquard", n: 5, title: "Jacquard Chaddars", tag: "Bale 5 of 6 · Solapur's woven bedsheet", tone: "deep", items: [JACQUARD, ...JACQUARDS],
    lead: "The design is woven into the cloth on Jacquard looms, not printed on it, so it can't crack or peel.",
    facts: [["Sizes", "6090 · 72100"], ["Styles", "Flowers, hearts, vines and diamonds"], ["Colours", "Five grounds shown here"]] },
  { id: "patta", n: 6, title: "Patta Chaddars", tag: "Bale 6 of 6 · stripes, and nothing but", tone: "deep", items: [PATTA, ...PATTAS],
    lead: "Solapur's striped everyday chaddar in heavy cotton, in deep, earthy colours.",
    facts: [["Sizes", "18″ × 120″ to 15′ × 10′, six in all"], ["Styles", "Border bands and all-over stripes"], ["Finish", "Knotted tassels in the cloth's colours"]] },
];

export const ITEMS: Readonly<Record<string, Item>> = Object.fromEntries(CHAPTERS.flatMap((c) => c.items.map((i) => [i.id, i])));

/** Pictures used by the page that are not catalogue items (source sizes; the 960 file keeps the aspect). */
export const PICS = {
  fan: { w: 988, h: 1212, alt: "Folded terry napkins fanned out in many colours, with a large pink napkin in front" },
  chaddars: { w: 1310, h: 1197, alt: "Jacquard and Patta chaddars together" },
  "hero-stack": { w: 1111, h: 1207, alt: "A stack of terry towels with a draped gold towel" },
  tower: { w: 894, h: 1420, alt: "" },
  "t-colours": { w: 395, h: 350, alt: "Twelve shades as round swatches" },
  "bath-white": { w: 986, h: 1304, alt: "A white terry bath robe on a hanger, a white Greek-key bath mat and folded white towels" },
  "bath-white-soft": { w: 986, h: 1304, alt: "" },
} as const;

/** Claims Master has not confirmed; nothing on the page may make them (spec §17). */
export const FORBIDDEN: readonly RegExp[] = [
  /within a day/i, /sample photo/i, /dye card/i, /from one mill/i, /can[’']t fade/i, /hard-wearing/i, /steady on repeat orders/i, /packed together/i,
];

export const chapterOf = (item: Item): Chapter => CHAPTERS.find((c) => c.id === item.kind)!;
/** Built-in renders live in /catalogue; photos added in the admin are served from /media/catalogue/<id>/img. */
export const imgSrc = (base: string, w: 160 | 480 | 960 | 1500) => (base.startsWith("/media/") ? `${base}-${w}.webp` : `/catalogue/${base}-${w}.webp`);
/** The large picture on the design sheet: with its threads where we have them. */
export const largeSrc = (it: Item) => imgSrc(it.img, it.yarn ? 1500 : 960);
export const chapterIn = (chapters: readonly Chapter[], item: Item): Chapter => chapters.find((c) => c.id === item.kind)!;
export const mapSrc = (map: string) => `/catalogue/maps/${map}.png`;
export const shadeByName = (item: Item, name: string | null): Shade | undefined =>
  name ? item.shades?.find(([n]) => n.toLowerCase() === name.toLowerCase()) : undefined;

/**
 * The colour a quote names: the shade picked, or the cloth's own. Only the main colour: stripes and motifs come with the
 * design, so they aren't listed. Two colours only where a design is shown as a pair of towels and no shade is picked.
 */
export function quoteColours(it: Item, shade: string | null): Shade[] {
  const picked = shadeByName(it, shade);
  if (picked) return [picked];
  if (it.shades && it.real) return it.realName ? [[it.realName, it.real[0]]] : [["", it.real[0]], ["", it.real[1]]];
  const main = it.yarns?.find(([, h]) => h === it.real?.[0]) ?? it.yarns?.[0];
  return main ? [main] : [];
}

const PRODUCT_NAME: Partial<Record<Kind, string>> = {
  terry: "Terry Towel", napkins: "Napkin", bouquets: "Napkin Bouquet", jacquard: "Jacquard Chaddar", patta: "Patta Chaddar",
};
/** What we sell first, then the design: "Patta Chaddar (Border Band)", "Bath Robe (Waffle)". Used wherever a quote is written. */
export function fullName(it: Pick<Item, "id" | "kind" | "name">): string {
  if (it.id === it.kind) return it.name; // the group picture that opens a chaddar chapter
  const robe = it.kind === "bath" && it.name.match(/^(.+) Robe$/);
  if (robe) return `Bath Robe (${robe[1]})`;
  const product = PRODUCT_NAME[it.kind];
  return product ? `${product} (${it.name})` : it.name;
}
