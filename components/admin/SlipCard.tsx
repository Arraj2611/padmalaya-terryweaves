import HexText from "./HexText";
import type { Item, Shade } from "@/lib/catalogue";
import { readSlip } from "@/lib/slip-read";

const Chips = ({ list }: { list: Shade[] }) => list.map(([n, hex], i) => (
  <span className="sw" key={i}><i style={{ background: hex }} aria-hidden="true" />{n} <small>{hex}</small></span>
));

/** A history entry. A sample slip shows each design with its picture, colours, size and quantity; anything else is text. */
export default function SlipCard({ text, items }: { text: string; items: Readonly<Record<string, Item>> }) {
  const s = readSlip(text, items);
  if (!s) return <span className="pre"><HexText text={text} /></span>;
  return (
    <>
      {s.before && <span className="pre"><HexText text={s.before} /></span>}
      <span className="slip-list">
        {s.rows.map((r, i) => {
          const name = `${s.rows.length > 1 ? `${i + 1}. ` : ""}${r.name}`;
          return (
            <span className="slip-row" key={i}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {r.img ? <a href={r.href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true"><img src={r.img} alt="" width={92} height={92} loading="lazy" /></a> : <span className="slip-noimg" aria-hidden="true" />}
              <span className="slip-facts">
                {r.href ? <a className="slip-name" href={r.href} target="_blank" rel="noopener noreferrer">{name}</a> : <span className="slip-name">{name}</span>}
                {r.colour.length > 0 && <span className="slip-fact"><em>{r.colourLabel}</em><span><Chips list={r.colour} /></span></span>}
                {r.yarns.length > 0 && <span className="slip-fact"><em>{r.yarnLabel}</em><span><Chips list={r.yarns} /></span></span>}
                {r.sizes && <span className="slip-fact"><em>Size</em><span>{r.sizes}</span></span>}
                {r.qty && <span className="slip-fact"><em>Quantity</em><b>{r.qty}</b></span>}
              </span>
            </span>
          );
        })}
      </span>
      {s.after && <span className="pre"><HexText text={s.after} /></span>}
    </>
  );
}
