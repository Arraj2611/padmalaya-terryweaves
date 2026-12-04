"use client";
// Sizes drawn to scale beside a 170 cm person. Terry and napkins get a size table beside the drawing; patta's
// room-sized chaddars fill the width with a read-out underneath. Hover, focus or tap a size to pick it.
import { useEffect, useRef, useState } from "react";
import { NAPKIN_SIZES, PATTA_SIZES, TERRY_SIZES } from "@/lib/catalogue";
import { layoutScale, type ScaleKind } from "@/lib/scale";

const ROWS = { terry: TERRY_SIZES, napkins: NAPKIN_SIZES, patta: PATTA_SIZES };
const STRIPES = ["#EC8204", "#C8386F", "#F0C405", "#2E8B57", "#2C6BC2", "#D0402F"];

export default function SizeScale({ kind }: { kind: ScaleKind }) {
  const host = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1096);
  const [sel, setSel] = useState(kind === "terry" ? 2 : 0);
  useEffect(() => {
    const el = host.current!;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const dark = kind === "patta", rows = ROWS[kind], L = layoutScale(kind, w);
  const ink = dark ? "#C5CBE8" : "#5D648C", name = dark ? "#FFFFFF" : "#26357A";
  const { person: P } = L;
  const r = rows[sel];

  return (
    <div ref={host} className={`cat-scale ${dark ? "is-wide cat-scale-dark" : "is-tabbed"}`} data-kind={kind}>
      <div className="cat-fig">
        <svg viewBox={`0 0 ${L.width} ${L.height}`} width={L.width} height={L.height} role="group" aria-label="Sizes drawn to scale beside a 170 cm person">
          <defs>
            <pattern id={`cat-tw-${kind}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" fill={dark ? "#26357A" : "#FFFFFF"} />
              <rect width="2" height="7" fill={dark ? "rgba(255,255,255,.07)" : "rgba(38,53,122,.06)"} />
            </pattern>
            <pattern id={`cat-two-${kind}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" fill="#FBF1DC" />
              <rect width="2" height="7" fill="rgba(184,134,43,.2)" />
            </pattern>
            {dark && (
              <pattern id={`cat-st-${kind}`} width="40" height="44" patternUnits="userSpaceOnUse">
                {STRIPES.map((c, j) => <rect key={c} y={j * 7.33} width="40" height="7.33" fill={c} />)}
                <rect y="21" width="40" height="1.4" fill="#F6D24A" />
              </pattern>
            )}
          </defs>
          <g aria-hidden="true" fill={dark ? "#5C6AA8" : "#AEB4D0"}>
            <circle cx={P.x + P.w / 2} cy={P.y + P.h * 0.065} r={P.h * 0.065} />
            <rect x={P.x + P.w * 0.18} y={P.y + P.h * 0.15} width={P.w * 0.64} height={P.h * 0.43} rx={P.w * 0.3} />
            <rect x={P.x + P.w * 0.24} y={P.y + P.h * 0.52} width={P.w * 0.22} height={P.h * 0.48} rx={P.w * 0.1} />
            <rect x={P.x + P.w * 0.54} y={P.y + P.h * 0.52} width={P.w * 0.22} height={P.h * 0.48} rx={P.w * 0.1} />
            <text x={P.x + P.w / 2} y={L.base + 20} textAnchor="middle" fontSize="12" fill={ink}>170 cm</text>
          </g>
          {L.pieces.map((p, i) => {
            const on = i === sel, hem = Math.min(9, p.h * 0.09);
            return (
              <g key={p.label} className={`cat-it${on ? " is-on" : ""}`} tabIndex={0} role="button" aria-label={p.aria} aria-pressed={on}
                opacity={dark && !on ? 0.5 : 1} onPointerEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)}>
                <rect className="cat-cloth" x={p.x} y={p.y} width={p.w} height={p.h} rx="1.5" strokeWidth={on ? 2.5 : 1.5}
                  fill={dark ? `url(#cat-st-${kind})` : on ? `url(#cat-two-${kind})` : `url(#cat-tw-${kind})`}
                  stroke={on ? (dark ? "#DDB866" : "#B8862B") : dark ? "#4B5794" : "#C9CDDE"} />
                {!dark && (
                  <>
                    <rect x={p.x} y={p.y} width={p.w} height={hem} fill="#E6E8F1" />
                    <rect x={p.x} y={p.y + p.h - hem} width={p.w} height={hem} fill="#E6E8F1" />
                  </>
                )}
                <text x={p.x + p.w / 2} y={L.base + 20} textAnchor="middle" fontFamily="var(--f-display)" fontSize={L.fontSize} fill={name}>{p.label}</text>
                <text x={p.x + p.w / 2} y={L.base + 38} textAnchor="middle" fontSize="12" fill={ink}>{p.sub}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {dark ? (
        <p className="cat-scale-read" aria-live="polite"><b>{r.code}</b><span>{r.inch} · {r.cm}</span></p>
      ) : (
        <table className="cat-sz-tab">
          <thead>
            <tr>
              {(kind === "terry" ? ["Size", "Inches", "GSM", "Use"] : ["Size", "Centimetres"]).map((h) => <th key={h} scope="col">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((s, i) => (
              <tr key={s.code} className={i === sel ? "is-on" : undefined} onPointerEnter={() => setSel(i)} onClick={() => setSel(i)}>
                {kind === "terry" ? (
                  <>
                    <td>{s.code}</td>
                    <td>{s.inch}<small>{s.cm}</small></td>
                    <td>{s.gsm}</td>
                    <td>{s.use}</td>
                  </>
                ) : (
                  <>
                    <td>{s.inch}</td>
                    <td>{s.cm}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
