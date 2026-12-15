import ProductRow, { type Product } from "./ProductRow";

const RANGE: Product[] = [
  {
    kind: "jacquard",
    name: "Jacquard Chaddars",
    marathi: "जॅकार्ड चादर",
    desc: "Bedsheets with the design woven into the cloth on Jacquard looms, so the pattern can't fade, crack or peel.",
    specs: [["Sizes", "6090 · 72100"], ["Design", "Our motifs or yours"], ["Colours", "To order"]],
    quote: "Jacquard chaddars",
    label: "Jacquard chaddar sample: a diamond lattice woven as damask, with a border and loose warp ends",
  },
  {
    kind: "terry",
    name: "Terry Towels",
    marathi: "टेरी टॉवेल",
    desc: "Our own range, woven in Solapur: solid towels with bead, pinstripe, satin or honeycomb borders, heavy hotel towels, and yarn-dyed Jacquard, velour and polka-dot designs.",
    specs: [["Sizes", "1421 · 1938 · 2754 · 3060 · 3672"], ["Styles", "Eight designs, from solid to Jacquard"], ["Weight", "GSM to your spec"]],
    quote: "Terry towels",
    label: "Terry towel sample in the chosen design and colour"
  },
  {
    kind: "napkin",
    name: "Napkins",
    marathi: "नॅपकिन",
    desc: "Small terry napkins for salons, kitchens, hotels and gifting. Plain, raised squares, embroidered, zigzag or ribbed. Also rolled into napkin bouquets for weddings, events and gifting.",
    specs: [["Sizes", "12″ × 18″ · 14″ × 21″ · 19″ × 32″"], ["Styles", "Plain, Square, Embroidered, Zigzag, Ribbed"], ["Colours", "Mixed or single shade"]],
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
    desc: "Bath robes in looped terry, waffle weave or sheared terry, with a shawl collar, belt and two patch pockets, for hotels, spas and salons.",
    specs: [["Cloth", "Terry, waffle or sheared"], ["Colours", "White or cream"], ["Sizes", "To order"]],
    quote: "Bath robes",
    label: "White terry bath robe with a shawl collar, on a hanger",
  },
  {
    kind: "patta",
    name: "Patta Chaddars",
    marathi: "पट्टा चादर",
    desc: "Solapur's striped everyday chaddar. Hard-wearing, easy to stock and steady on repeat orders.",
    specs: [["Sizes", "18″ × 120″ to 15′ × 10′"], ["Packing", "Retail or bulk bales"], ["Orders", "Bulk and repeat"]],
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
          <div>
          <p>
            Every piece is made to order, in your size, weight, colours and packing.{" "}
            <span className="hint-hover">Move over a cloth</span>
            <span className="hint-touch">Hold a finger on a cloth</span> to see its weave through a pick glass, the lens buyers use to
            count threads, and try a colourway to see it re-woven.
          </p>
          <a className="btn btn-quiet head-cta" href="/catalogue">
            Open the catalogue
          </a>
          </div>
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
