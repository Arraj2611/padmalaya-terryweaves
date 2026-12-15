import type { ReactNode } from "react";
import { PICS, type Chapter as ChapterData, type Item } from "@/lib/catalogue";
import ItemCard from "./ItemCard";
import Pic from "./Pic";
import SizeScale from "./SizeScale";
import type { ScaleKind } from "@/lib/scale";
import Bloom from "./unveil/Bloom";
import Fan from "./unveil/Fan";
import Loom from "./unveil/Loom";
import Stack from "./unveil/Stack";
import Steam from "./unveil/Steam";
import Stripes from "./unveil/Stripes";

const CARD = "(max-width: 900px) 45vw, 280px";
const scale = (kind: ScaleKind) => <SizeScale kind={kind} />;

function Terry({ items }: { items: readonly Item[] }) {
  return (
    <>
      <Stack items={items} />
      <h3 className="cat-sub">All eleven designs</h3>
      <p className="cat-sub-note">Tap a design to see it large, try it in another shade, and add it to your slip. Colours on screen are a guide only.</p>
      <div className="cat-cards" id="cat-cards-terry">
        {items.map((it) => <ItemCard key={it.id} it={it} sizes={CARD} />)}
        <div className="cat-note-card">
          <Pic base="t-colours" {...PICS["t-colours"]} sizes="220px" />
          <b>The shades to try</b>
          <p>Open any design to see it in these twelve, or send us a swatch of your own.</p>
        </div>
      </div>
      <h3 className="cat-sub">Sizes, drawn to scale</h3>
      {scale("terry")}
    </>
  );
}

function Napkins({ items }: { items: readonly Item[] }) {
  return (
    <>
      <div className="cat-split">
        <Fan />
        <div className="cat-copy">
          <h3 className="cat-sub cat-sub-top">Five styles</h3>
          <p>Tap a style to see it large and try it in another shade.</p>
          <div className="cat-cards cat-cards-3" id="cat-cards-napkins">
            {items.map((it) => <ItemCard key={it.id} it={it} sizes={CARD} />)}
          </div>
        </div>
      </div>
      <h3 className="cat-sub">Sizes, drawn to scale</h3>
      {scale("napkins")}
    </>
  );
}

function Bouquets({ items }: { items: readonly Item[] }) {
  return (
    <>
      <Bloom items={items} />
      <div className="cat-logo-note">
        <b>Your logo, on every napkin</b>
        <p>Logo print on request: a company or event logo on the napkins. Tell us the occasion, the colours and the count.</p>
      </div>
    </>
  );
}

function Bath({ items }: { items: readonly Item[] }) {
  return (
    <div className="cat-split">
      <Steam />
      <div className="cat-copy">
        <h3 className="cat-sub cat-sub-top">The hotel room, in terry</h3>
        <p>Robes in white terry with a shawl collar, a belt and two patch pockets. Mats with a Greek-key border in six shades: open the mat to try them.</p>
        <div className="cat-cards cat-cards-3 cat-bath-cards" id="cat-cards-bath">
          {items.map((it) => <ItemCard key={it.id} it={it} sizes={CARD} />)}
        </div>
      </div>
    </div>
  );
}

function Jacquard({ items }: { items: readonly Item[] }) {
  const [it, ...styles] = items;
  return (
    <>
    <div className="cat-split cat-split-chad">
      <Loom item={it} />
      <div className="cat-copy">
        <h3 className="cat-sub cat-sub-top">From the design chart to the cloth</h3>
        <p>
          Every Jacquard motif starts as a squared design chart, one square for each crossing of the threads, and the loom
          weaves it into the cloth: flowers, diamonds and lattices on royal blue, maroon or green, with SOLAPUR woven into
          the border and knotted tassels at both ends.
        </p>
        <button className="btn cat-btn-zari" type="button" data-open="jacquard">See it large</button>
      </div>
    </div>
    <h3 className="cat-sub">Four styles</h3>
    <p className="cat-sub-note">Tap a style to see its threads up close and try it on another ground.</p>
    <div className="cat-cards cat-chad-cards" id="cat-cards-jacquard">
      {styles.map((s) => <ItemCard key={s.id} it={s} sizes={CARD} />)}
    </div>
    </>
  );
}

function Patta({ items }: { items: readonly Item[] }) {
  const [it, ...styles] = items;
  return (
    <>
      <div className="cat-split cat-split-chad">
        <Stripes item={it} />
        <div className="cat-copy">
          <h3 className="cat-sub cat-sub-top">Every band, a weft colour</h3>
          <p>
            All-over stripes in saffron, magenta, green and blue with thin yellow pinstripes, or a solid maroon, rust, royal
            blue or green body with a striped band near each end.
          </p>
          <button className="btn cat-btn-zari" type="button" data-open="patta">See it large</button>
        </div>
      </div>
      <h3 className="cat-sub">Six styles</h3>
      <p className="cat-sub-note">One with a solid body and a border band, five striped all over. Tap a style to see the weave up close.</p>
      <div className="cat-cards cat-cards-3 cat-chad-cards" id="cat-cards-patta">
        {styles.map((s) => <ItemCard key={s.id} it={s} sizes={CARD} />)}
      </div>
      <h3 className="cat-sub">Sizes, drawn to scale</h3>
      {scale("patta")}
      <div className="cat-pair">
        <Pic base="chaddars" {...PICS.chaddars} sizes="(max-width: 900px) 90vw, 520px" />
        <div>
          <h3 className="cat-sub cat-sub-top">Both kinds, one supplier</h3>
          <p>Order Jacquard and Patta chaddars together with your towels, from one supplier.</p>
          <button className="btn cat-btn-zari" type="button" data-open-slip>Open your sample slip</button>
        </div>
      </div>
    </>
  );
}

const BODY: Record<ChapterData["id"], (p: { items: readonly Item[] }) => ReactNode> = {
  terry: Terry, napkins: Napkins, bouquets: Bouquets, bath: Bath, jacquard: Jacquard, patta: Patta,
};

export default function Chapter({ c }: { c: ChapterData }) {
  const Body = BODY[c.id];
  return (
    <section className={`cat-ch cat-tone-${c.tone}`} id={c.id} data-tone={c.tone} aria-labelledby={`h-${c.id}`}>
      <div className="wrap">
        {c.id === "patta" && <div className="cat-divider" aria-hidden="true" />}
        <header className="cat-head">
          <div>
            <div className="cat-tag">
              <h2 id={`h-${c.id}`}>{c.title}</h2>
              <small>{c.tag}</small>
            </div>
            <p className="cat-lead">{c.lead}</p>
          </div>
          <dl className="cat-facts">
            {c.facts.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </header>
        <Body items={c.items} />
      </div>
    </section>
  );
}
