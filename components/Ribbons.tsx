// Two woven tapes crossing under the hero, running in opposite directions like warp and weft.
import type { CSSProperties } from "react";

const EN = [
  "Jacquard Chaddars",
  "Terry Towels",
  "Patta Chaddars",
  "Woven in Solapur",
  "Private-label packing",
  "Bulk and repeat orders",
  "Sizes, GSM and colours to order",
];
const MR = ["पद्मालय टेरीवीव्स", "जॅकार्ड चादर", "टेरी टॉवेल", "पट्टा चादर", "सोलापूर"];

function Knot() {
  // a small woven diamond between words
  return (
    <svg className="knot" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 5.2 10.8 8 8 10.8 5.2 8Z" fill="currentColor" />
    </svg>
  );
}

function Track({ words, repeat }: { words: string[]; repeat: number }) {
  const set = Array.from({ length: repeat }, () => words).flat();
  return (
    <div className="ribbon-track">
      {[0, 1].map((half) => (
        <div className="ribbon-set" key={half}>
          {set.map((w, i) => (
            <span className="ribbon-item" key={i}>
              {w}
              <Knot />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Ribbons() {
  return (
    <div className="ribbons" aria-hidden="true">
      <div className="ribbon ribbon-weft" style={{ "--dur": "64s" } as CSSProperties}>
        <Track words={MR} repeat={4} />
      </div>
      <div className="ribbon ribbon-warp" style={{ "--dur": "52s" } as CSSProperties}>
        <Track words={EN} repeat={2} />
      </div>
    </div>
  );
}
