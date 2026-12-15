import type { Item } from "@/lib/catalogue";
import Pic from "./Pic";

/** A design, style or format. Tapping it opens the design sheet (handled by CatalogueProvider). */
export default function ItemCard({ it, sizes }: { it: Item; sizes: string }) {
  const dots = it.real && it.kind !== "bath";
  return (
    <button className="cat-card" type="button" data-open={it.id}>
      <span className="cat-plate">
        <Pic base={it.img} w={it.w} h={it.h} alt={it.alt} sizes={sizes} />
      </span>
      <b>{it.name}</b>
      <em>{it.pile}</em>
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
