// The Padmalaya lotus. With `shineId`, a band of light keeps sweeping across it, like zari catching a lamp.

const PETAL = "M60 14C79 38 79 70 60 96C41 70 41 38 60 14Z";
const SIDE: [number, number][] = [[-36, 0.82], [36, 0.82], [-70, 0.56], [70, 0.56]];

function Petals() {
  return (
    <>
      <path d={PETAL} />
      {SIDE.map(([a, s]) => (
        <path key={a} d={PETAL} transform={`rotate(${a} 60 96) translate(60 96) scale(${s}) translate(-60 -96)`} />
      ))}
    </>
  );
}
function Heart() {
  return (
    <>
      <path d="M60 34C70 52 70 72 60 86C50 72 50 52 60 34Z" />
      <path d="M60 50C65 60 65 72 60 80C55 72 55 60 60 50Z" />
    </>
  );
}

export default function LotusMark({ className, shineId }: { className?: string; shineId?: string }) {
  return (
    <svg className={className} viewBox="0 6 120 96" aria-hidden="true" focusable="false">
      {shineId && (
        <defs>
          <linearGradient
            id={shineId}
            gradientUnits="userSpaceOnUse"
            x1="0" y1="6" x2="120" y2="102"
            gradientTransform="translate(-170 -136)"
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".4" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#FFF4D2" stopOpacity=".95" />
            <stop offset=".6" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
            {/* one sweep, then rest: between sweeps nothing animates, so the page is not repainted */}
            <animateTransform
              id={`${shineId}-sweep`}
              attributeName="gradientTransform"
              type="translate"
              values="-170 -136; 170 136"
              dur="2.1s"
              begin={`1s; ${shineId}-sweep.end+6s`}
            />
          </linearGradient>
        </defs>
      )}
      <g fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
        <Petals />
      </g>
      <g fill="none" stroke="var(--lotus-accent, #B8862B)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <Heart />
      </g>
      {shineId && (
        <g className="lotus-shine" fill="none" stroke={`url(#${shineId})`} strokeLinecap="round" strokeLinejoin="round">
          <g strokeWidth="4.5"><Petals /></g>
          <g strokeWidth="3.5"><Heart /></g>
        </g>
      )}
    </svg>
  );
}
