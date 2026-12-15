import { ITEMS, type Chapter } from "@/lib/catalogue";
import Pic from "./Pic";
import StillLife from "./StillLife";

const BALES = [
  { href: "#terry", img: "t-peacock", w: ITEMS.peacock.w, h: ITEMS.peacock.h, name: "Terry Towels", note: "{terry} designs, 5 sizes" },
  { href: "#napkins", img: "n-plain", w: ITEMS.plain.w, h: ITEMS.plain.h, name: "Napkins", note: "{napkins} styles, 3 sizes" },
  { href: "#bouquets", img: "b-cone", w: ITEMS.cone.w, h: ITEMS.cone.h, name: "Napkin Bouquets", note: "Baskets, cones and stems" },
  { href: "#bath", img: "mat", w: ITEMS.mat.w, h: ITEMS.mat.h, name: "Bath Linen", note: "Robes, mats and sets" },
  { href: "#jacquard", img: "jacquard", w: ITEMS.jacquard.w, h: ITEMS.jacquard.h, name: "Jacquard Chaddars", note: "{jacquard} styles, woven-in motifs" },
  { href: "#patta", img: "patta", w: ITEMS.patta.w, h: ITEMS.patta.h, name: "Patta Chaddars", note: "{patta} styles, deep stripes" },
];

export default function CatalogueHero({ chapters }: { chapters: readonly Chapter[] }) {
  const count = (id: string) => String(chapters.find((c) => c.id === id)?.items.length ?? 0);
  const styles = (id: string) => String(Math.max(1, Number(count(id)) - 1)); // the first is the group picture
  const note = (n: string) => n.replace("{terry}", count("terry")).replace("{napkins}", count("napkins"))
    .replace("{jacquard}", styles("jacquard")).replace("{patta}", styles("patta"));
  return (
    <section className="cat-cover" id="cover" aria-labelledby="h-cover">
      <div className="wrap">
        <div className="cat-cover-grid">
          <div>
            <p className="cat-kicker">Catalogue for 2026–27</p>
            <h1 id="h-cover">
              <span className="cat-ln"><span>The Sample</span></span>
              <span className="cat-ln"><span>Room</span></span>
            </h1>
            <span className="cat-thread" aria-hidden="true" />
            <p className="cat-cover-copy">
              Walk through our sample room: every towel, napkin, bouquet and chaddar we offer, in each design, shade and size.
              Open a bale to begin.
            </p>
            <div className="cat-cover-actions">
              <a className="btn" href="#terry">Open the first bale</a>
              <button className="btn btn-quiet" type="button" data-open-slip>Your sample slip</button>
            </div>
          </div>
          <StillLife />
        </div>
        <nav className="cat-bales" aria-label="Bales in this catalogue">
          {BALES.map((b) => (
            <a key={b.href} className="cat-bale" href={b.href}>
              <Pic base={b.img} w={b.w} h={b.h} alt="" sizes="64px" />
              <span><b>{b.name}</b><small>{note(b.note)}</small></span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
