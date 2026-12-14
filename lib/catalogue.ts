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
  real?: readonly [string, string]; realName?: string;
  map?: string; L?: readonly number[];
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

type Real = readonly [string, string];
const T = (id: string, name: string, pile: string, desc: string, w: number, h: number, L: readonly number[], real: Real): Item => ({
  id, kind: "terry", name, pile, desc, img: `t-${id}`, map: `m-${id}`, w, h, L, real, alt: `${name} terry towels, ${pile.toLowerCase()}`,
  shades: SHADES, sizes: TERRY_SIZES, product: "Terry towels",
});
const N = (id: string, file: string, name: string, pile: string, desc: string, w: number, h: number, L: readonly number[], real: Real): Item => ({
  id, kind: "napkins", name, pile, desc, img: `n-${file}`, map: `m-${file}`, w, h, L, real, alt: `${name} napkins, ${pile.toLowerCase()}`,
  shades: SHADES, sizes: NAPKIN_SIZES, product: "Napkins",
});
const BOUQUET_NOTE = "Logo print on request. Sold per piece, with a minimum of about 20 pieces depending on the order.";
const B = (id: string, name: string, pile: string, desc: string, w: number, h: number): Item => ({
  id, kind: "bouquets", name, pile, desc, img: `b-${id}`, w, h, alt: `${name}: ${desc}`, note: BOUQUET_NOTE,
  sizesText: "Per piece, minimum about 20", product: "Napkin bouquets",
});

const TERRY: Item[] = [
  T("velour-bloom", "Velour Bloom", "Sheared velour", "Sheared velour with tone-on-tone flowers, finished with a shiny Jacquard border in Daisy, Diamond or Rose.", 397, 349, [0.479, 0.358], ["#619732", "#C92158"]),
  T("peacock", "Peacock", "Feather motif", "A white peacock-feather paisley woven on a band of shiny stripes.", 399, 348, [0.4545, 0.6323], ["#2A8CC5", "#DCA015"]),
  T("waffle-floral", "Waffle Floral", "Waffle pile", "Waffle-check pile with a shiny floral scroll band between double rows of white beads.", 397, 349, [0.41, 0.5203], ["#C83866", "#D07812"]),
  T("leaf-panel", "Leaf Panel", "Leaf spray", "A pale panel of leaf sprays in the towel's own colour, outlined in maroon.", 397, 349, [0.4436, 0.4079], ["#D54D3C", "#1882C0"]),
  T("monogram", "Monogram", "Letter band", "A diagonal-rib body with a maroon-and-white candy-stripe band carrying a large shiny letter.", 395, 339, [0.4702, 0.5645], ["#509649", "#E78418"]),
  T("crinkle-diamond", "Crinkle Diamond", "Crinkle pile", "Crinkled pile with shiny rib lines and a band of stacked diamonds.", 397, 338, [0.4046, 0.6871], ["#D42C6E", "#E2B616"]),
  T("madras-check", "Madras Check", "Windowpane", "Velour with a windowpane of red triple lines and white single lines.", 395, 337, [0.666, 0.3696], ["#E39426", "#1073C1"]),
  T("zigzag-brick", "Zigzag Brick", "Velour texture", "Sheared zigzags, a plain band between two shiny lines, and brick blocks at the end.", 392, 338, [0.4035, 0.6715], ["#D73A26", "#E0B308"]),
  T("satin-tile", "Satin Tile", "Shiny squares", "A grid of shiny squares between two ladder strips.", 398, 353, [0.372, 0.5327], ["#D12259", "#46AE7C"]),
  T("satin-arrow", "Satin Arrow", "Arrow stripes", "Four shiny arrow-weave stripes across the end.", 401, 352, [0.47, 0.4369], ["#DB5038", "#2985C4"]),
  T("ladder-pique", "Ladder Piqué", "Piqué band", "A diamond-texture band between two openwork ladder lines, with a shiny hem.", 401, 353, [0.6999, 0.3941], ["#E2B90D", "#197CB7"]),
];
const NAPKINS: Item[] = [
  N("ribbed-shine", "ribbed-shine", "Ribbed Shine", "Pile ribs", "Pile ribs with fine shiny lines running through them.", 498, 418, [0.4188, 0.549], ["#E22D69", "#EE6D17"]),
  N("zigzag-napkin", "zigzag-brick-napkin", "Zigzag Brick", "Sheared chevrons", "Sheared chevrons and a brick band, the napkin cousin of our Zigzag Brick towel.", 493, 419, [0.3246, 0.7142], ["#0C69C2", "#F1B806"]),
  N("plain", "plain", "Plain", "Solid, pinstriped", "A bright solid with white pinstripe bands and a twill hem.", 477, 420, [0.369, 0.665], ["#DC1E64", "#F0A206"]),
  N("square", "square", "Square", "Raised blocks", "Raised three-bar blocks set in a checker.", 503, 420, [0.5421, 0.4336], ["#F16C1D", "#389632"]),
  N("embroidered", "embroidered", "Embroidered", "Daisy chain", "Tonal stripes with an embroidered daisy chain.", 504, 424, [0.657, 0.5585], ["#E4A714", "#3DA7DF"]),
];
const BOUQUETS: Item[] = [
  B("pastel", "Pastel Basket", "Roses and lilies", "Napkin roses and napkin lilies with pearl centres, in pastel shades, wrapped in cellophane in a wicker basket.", 928, 1124),
  B("cone", "Rose Cone", "Nine roses", "Nine napkin roses with baby’s breath in a woven cone, finished with a satin bow and a flower.", 814, 1124),
  B("bright", "Bright Basket", "Eight roses", "Eight bright napkin roses wrapped in pink net, in a wicker basket with a satin bow.", 1050, 1124),
  B("stems", "Single Stems", "One rose each", "Single napkin roses on green stems, each in its own cellophane sleeve with a bow. For guests, one by one.", 954, 1124),
];
const BATH: Item[] = [
  { id: "robe", kind: "bath", name: "Bath Robes", pile: "White terry", desc: "White terry robes with a shawl collar, a belt and two patch pockets, cut generously for hotel guests.", img: "robe", w: 433, h: 1012, alt: "A white terry bath robe with a shawl collar", sizesText: "Sizes to order", product: "Bath robes" },
  { id: "mat", kind: "bath", name: "Bath Mats", pile: "Greek-key border", desc: "Terry bath mats with a Greek-key border, for hotel bathrooms. Shown in royal blue; try the other five shades.", img: "mat", map: "m-mat", w: 894, h: 1034, L: [0.1763], real: ["#1F45B5", "#1F45B5"], realName: "Royal blue", alt: "A royal blue terry bath mat with a Greek-key border", shades: MAT_SHADES, sizesText: "Sizes to order", product: "Bath mats" },
  { id: "sets", kind: "bath", name: "Bath Sets", pile: "Robe, mat and towels", desc: "A robe, a mat and matching towels as one set, for hotel rooms, spas and salons.", img: "bath-set", w: 889, h: 1124, alt: "A bath set: a white robe, a blue Greek-key bath mat and two folded towels", sizesText: "Towels in 2754, 3060 and 3672", product: "More than one" },
];
const JACQUARD: Item = {
  id: "jacquard", kind: "jacquard", name: "Jacquard Chaddars", pile: "Woven-in motifs",
  desc: "Bedsheets with the design woven into the cloth on Jacquard looms, so the pattern can’t crack or peel. SOLAPUR woven into the border, knotted tassels at both ends.",
  img: "jacquard", w: 867, h: 962, alt: "Three folded Jacquard chaddars with tassels: royal blue with cream flowers and a woven SOLAPUR border in front, maroon and green behind",
  sizes: [{ code: "6090" }, { code: "72100" }], product: "Jacquard chaddars",
};
const PATTA: Item = {
  id: "patta", kind: "patta", name: "Patta Chaddars", pile: "Stripes",
  desc: "Plain-woven, heavy cotton chaddars in bright stripes: all-over bands with yellow pinstripes, or a solid body with a striped band near each end. Bright colours only.",
  img: "patta", w: 1189, h: 1312, alt: "Three folded patta chaddars with knotted multicolour tassels: maroon with a striped band in front, rust and all-over stripes behind",
  sizes: PATTA_SIZES, product: "Patta chaddars",
};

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
    lead: "White terry robes, Greek-key bath mats, and sets matched with our towels.",
    facts: [["Robes", "White, shawl collar, belted"], ["Mats", "Greek-key border, six shades"], ["Sets", "Towels, robe and mat as one set"]] },
  { id: "jacquard", n: 5, title: "Jacquard Chaddars", tag: "Bale 5 of 6 · Solapur's woven bedsheet", tone: "deep", items: [JACQUARD],
    lead: "The design is woven into the cloth on Jacquard looms, not printed on it, so it can't crack or peel.",
    facts: [["Sizes", "6090 · 72100"], ["Design", "Woven-in motifs, SOLAPUR border"], ["Colours", "Rich grounds with cream motifs"]] },
  { id: "patta", n: 6, title: "Patta Chaddars", tag: "Bale 6 of 6 · stripes, and nothing but", tone: "deep", items: [PATTA],
    lead: "Solapur's striped everyday chaddar in heavy cotton, in bright colours only.",
    facts: [["Sizes", "18″ × 120″ to 15′ × 10′, six in all"], ["Styles", "All-over stripes, or a solid body with border bands"], ["Finish", "Knotted tassels in the cloth's colours"]] },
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
export const imgSrc = (base: string, w: 160 | 480 | 960) => (base.startsWith("/media/") ? `${base}-${w}.webp` : `/catalogue/${base}-${w}.webp`);
export const chapterIn = (chapters: readonly Chapter[], item: Item): Chapter => chapters.find((c) => c.id === item.kind)!;
export const mapSrc = (map: string) => `/catalogue/maps/${map}.png`;
export const shadeByName = (item: Item, name: string | null): Shade | undefined =>
  name ? item.shades?.find(([n]) => n.toLowerCase() === name.toLowerCase()) : undefined;
