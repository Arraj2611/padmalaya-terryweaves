import ProductRow, { type Product } from "./ProductRow";

const RANGE: Product[] = [
  {
    kind: "jacquard",
    name: "Jacquard Chaddars",
    marathi: "जॅकार्ड चादर",
    desc: "Bedsheets with the design woven into the cloth on Jacquard looms, so the pattern can't fade, crack or peel.",
    specs: [["Sizes", "Single, double, custom"], ["Design", "Our motifs or yours"], ["Colours", "To order"]],
    quote: "Jacquard chaddars",
    label: "Jacquard chaddar sample: a diamond lattice woven as damask, with a border and loose warp ends",
  },
  {
    kind: "terry",
    name: "Terry Towels",
    marathi: "टेरी टॉवेल",
    desc: "Looped-pile towels that soak up water and hold up to daily laundering, for homes, hotels and gyms.",
    specs: [["Sizes", "1421 · 2754 · 3060"], ["Styles", "Solid with border stripes, Jacquard"], ["Weight", "GSM to your spec"]],
    quote: "Terry towels",
    label: "Terry towel sample: looped pile, solid with herringbone border stripes, or Jacquard with stripe panels and a raised motif",
  },
  {
    kind: "napkin",
    name: "Napkins",
    marathi: "नॅपकिन",
    desc: "Small terry napkins for salons, kitchens, hotels and gifting. Plain with white pinstripes, raised squares, or embroidered.",
    specs: [["Size", "1421 · 14″ × 21″"], ["Styles", "Plain, Square, Embroidered"], ["Colours", "Mixed or single shade"]],
    quote: "Napkins",
    label: "Terry napkin sample",
  },
  {
    kind: "mat",
    name: "Bath Mats",
    marathi: "बाथ मॅट",
    desc: "Heavy terry bath mats with a Greek-key border pressed into the pile, made for hotel bathrooms and daily washing.",
    specs: [["Design", "Greek-key border"], ["Colours", "Six shades, or yours"], ["Sizes", "To order"]],
    quote: "Bath mats",
    label: "Terry bath mat with a Greek-key border",
  },
  {
    kind: "robe",
    name: "Bath Robes",
    marathi: "बाथरोब",
    desc: "White terry bath robes with a shawl collar, belt and two patch pockets, for hotels, spas and salons.",
    specs: [["Colour", "White"], ["Style", "Shawl collar, belted"], ["Sizes", "To order"]],
    quote: "Bath robes",
    label: "White terry bath robe with a shawl collar, on a hanger",
  },
  {
    kind: "patta",
    name: "Patta Chaddars",
    marathi: "पट्टा चादर",
    desc: "Solapur's striped everyday chaddar. Hard-wearing, easy to stock and steady on repeat orders.",
    specs: [["Stripes", "In your colourway"], ["Packing", "Retail or bulk bales"], ["Orders", "Bulk and repeat"]],
    quote: "Patta chaddars",
    label: "Patta chaddar sample: stripes in twill, with loose warp ends",
  },
];

export default function Products() {
  return (
    <section className="block products" id="range" aria-labelledby="range-title">
      <div className="wrap">
        <div className="head">
          <h2 id="range-title">What we weave</h2>
          <p>
            Every piece is made to order, in your size, weight, colours and packing.{" "}
            <span className="hint-hover">Move over a cloth</span>
            <span className="hint-touch">Tap a cloth</span> to see its weave through a pick glass, the lens buyers use to
            count threads, and try a colourway to see it re-woven.
          </p>
        </div>
        <ul className="range">
          {RANGE.map((p, i) => (
            <ProductRow key={p.kind} p={p} flip={i % 2 === 1} />
          ))}
        </ul>
      </div>
    </section>
  );
}
