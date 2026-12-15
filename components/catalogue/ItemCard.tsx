import type { Item } from "@/lib/catalogue";
import Pic from "./Pic";

/** A design, style or format. Tapping it opens the design sheet (handled by CatalogueProvider). */
export default function ItemCard({ it, sizes, shade }: { it: Item; sizes: string; shade?: string }) {
  const dots = it.real && it.kind !== "bath";
  return (
    <button className="cat-card" type="button" data-open={it.id} data-shade={shade}>
      <span className="cat-plate">
        <Pic base={it.img} w={it.w} h={it.h} alt={it.alt} sizes={sizes} />
      </span>
      <b>{it.name}</b>
      <em>{it.pile}</em>
      {it.kind === "bath" && it.real && it.realName && it.shades && it.shades.length < 3 && (
        <span className="cat-dots">
          {[it.real[0], ...it.shades.map(([, h]) => h)].map((c) => <i key={c} style={{ background: c }} />)}
          <span>{[it.realName, ...it.shades.map(([n]) => n)].join(" or ").replace(/ or (.)/g, (_, c: string) => ` or ${c.toLowerCase()}`)}</span>
        </span>
      )}
      {dots && (
        <span className="cat-dots">
          {it.real!.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
          {it.shades && <span>{it.shades.length} more shades to try</span>}
        </span>
      )}
    </button>
  );
}
