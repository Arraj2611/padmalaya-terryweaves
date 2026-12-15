import type { ReactNode } from "react";
import { PICS, type Chapter as ChapterData, type Item } from "@/lib/catalogue";
import ItemCard from "./ItemCard";
import Pic from "./Pic";
import SizeScale from "./SizeScale";
import type { ScaleKind } from "@/lib/scale";
import { countWord } from "@/lib/catalogue-overrides";
import Bloom from "./unveil/Bloom";
import Fan from "./unveil/Fan";
import Loom from "./unveil/Loom";
import Rail from "./unveil/Rail";
import Robes from "./unveil/Robes";
import Stack from "./unveil/Stack";
import Steam from "./unveil/Steam";
import Stripes from "./unveil/Stripes";

const CARD = "(max-width: 900px) 45vw, 280px";
const scale = (kind: ScaleKind) => <SizeScale kind={kind} />;

function Terry({ items }: { items: readonly Item[] }) {
  return (
    <>
      <Stack items={items} />
      <h3 className="cat-sub">All {countWord(items.length)} designs</h3>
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
          <h3 className="cat-sub cat-sub-top">{countWord(items.length, true)} styles</h3>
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

// the robes drawn for the hook scene; one with a new photo from the admin (no yarn map) is shown as an ordinary card
const isStaged = (it: Item) => it.id.startsWith("robe") && it.img === it.id && !!it.map;

function Bath({ items }: { items: readonly Item[] }) {
  const robes = items.filter(isStaged), rest = items.filter((it) => !isStaged(it));
  return (
    <>
      {robes.length > 0 && <Robes items={robes} sizes={CARD} />}
      {rest.length > 0 && (
        <div className={`cat-split${robes.length ? " cat-bath-rest" : ""}`}>
          <Steam />
          <div className="cat-copy">
            <h3 className="cat-sub cat-sub-top">The hotel room, in terry</h3>
            <p>Mats with a Greek-key border in six shades: open the mat to try them. Or order robe, mat and towels together as one set.</p>
            <div className="cat-cards cat-cards-3 cat-bath-cards" id="cat-cards-bath">
              {rest.map((it) => <ItemCard key={it.id} it={it} sizes={CARD} />)}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Jacquard({ items }: { items: readonly Item[] }) {
  const styles = items.slice(1);
  return <Loom items={styles.length ? styles : items} sizes={CARD} />;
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
            All-over stripes in mustard, brick red, plum, navy and bottle green with thin pinstripes, or a solid maroon,
            rust, navy or bottle green body with a striped band near each end.
          </p>
          <button className="btn cat-btn-zari" type="button" data-open="patta">See it large</button>
        </div>
      </div>
      {styles.length > 0 && (
        <>
          <h3 className="cat-sub">{countWord(styles.length, true)} {styles.length > 1 ? "styles" : "style"}, down off the rail</h3>
          <p className="cat-sub-note">Solid bodies with a border band, and stripes all over. Tap a style to see the weave up close.</p>
          <Rail items={styles} sizes={CARD} />
        </>
      )}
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
