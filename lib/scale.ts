// Sizes drawn to scale beside a 170 cm person. Pieces keep true relative size; the gap between two pieces
// grows when their labels would otherwise touch (narrow screens, small napkins).
import { NAPKIN_SIZES, PATTA_SIZES, TERRY_SIZES, type SizeRow } from "./catalogue";

export type ScaleKind = "terry" | "napkins" | "patta";
export type ScalePiece = { x: number; y: number; w: number; h: number; label: string; sub: string; aria: string };
export type ScaleLayout = {
  width: number; height: number; base: number; fontSize: number;
  person: { x: number; y: number; w: number; h: number }; pieces: ScalePiece[];
};

const ROWS: Record<ScaleKind, readonly SizeRow[]> = { terry: TERRY_SIZES, napkins: NAPKIN_SIZES, patta: PATTA_SIZES };
const PERSON_H = 170, PERSON_W = 46, LEFT = 12, LEAD = 44, SUB_PX = 12, EM = 0.56;

export function layoutScale(kind: ScaleKind, hostWidth: number): ScaleLayout {
  const rows = ROWS[kind], wide = kind === "patta";
  const height = wide ? 300 : 280, base = height - 54, top = 18;
  let lead0 = LEAD;
  const fontSize = wide ? 14 : 15, gapCm = wide ? 48 : 14;
  const labels = rows.map((r) => (kind === "napkins" ? r.inch : r.code));
  let subs = rows.map((r) => (kind === "terry" ? r.inch : r.cm.replace(" cm", "")));
  const kMax = (base - top) / Math.max(PERSON_H, ...rows.map((r) => r.h));
  const room = (i: number) =>
    Math.max((EM * fontSize * (labels[i - 1].length + labels[i].length)) / 2, (EM * SUB_PX * (subs[i - 1].length + subs[i].length)) / 2) + 6;

  // x of every piece for a given scale k (px per cm)
  const place = (k: number) => {
    const lead = Math.max(lead0, (lead0 === LEAD ? 61 : 40) - (PERSON_W * k) / 2 - (rows[0].w * k) / 2);
    const xs = [LEFT + PERSON_W * k + lead];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1].w * k, b = rows[i].w * k;
      const centre = Math.max(a / 2 + gapCm * k + b / 2, room(i));
      xs.push(xs[i - 1] + a / 2 + centre - b / 2);
    }
    const right = xs[xs.length - 1] + rows[rows.length - 1].w * k + LEFT;
    return { xs, right };
  };

  let k = kMax, width = wide ? Math.max(hostWidth, 560) : Math.ceil(place(kMax).right);
  const tight = !wide && hostWidth > 0 && width > hostWidth;
  if (tight) {
    // a phone: the whole row on one screen, with the inches left to the table underneath
    width = Math.max(hostWidth, 280);
    subs = rows.map(() => "");
    lead0 = 16;
  }
  if (wide || tight) {
    if (place(kMax).right > width) {
      let lo = 0.01, hi = kMax;
      for (let n = 0; n < 40; n++) {
        const mid = (lo + hi) / 2;
        if (place(mid).right <= width) lo = mid;
        else hi = mid;
      }
      k = lo;
    }
  }

  const { xs } = place(k);
  const ph = PERSON_H * k;
  return {
    width, height, base, fontSize,
    person: { x: LEFT, y: base - ph, w: PERSON_W * k, h: ph },
    pieces: rows.map((r, i) => ({
      x: xs[i], y: base - r.h * k, w: r.w * k, h: r.h * k, label: labels[i], sub: subs[i], aria: `${labels[i]}, ${r.cm}`,
    })),
  };
}
