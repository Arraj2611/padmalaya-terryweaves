import LiveBand from "./LiveBand";
import Reveal from "./Reveal";

function LoomIcon() {
  return (
    <svg className="pt-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path className="draw" pathLength={1} d="M10 58V10M54 58V10M6 12h52M8 48h48" />
      <path className="draw" pathLength={1} style={{ ["--d" as string]: ".25s" }} d="M17 12v34M23 12v34M29 12v34M35 12v34M41 12v34M47 12v34" />
      <path className="draw gold" pathLength={1} style={{ ["--d" as string]: ".6s" }} d="M14 31c6-5 30-5 36 0-6 5-30 5-36 0Z" />
    </svg>
  );
}
function SpecIcon() {
  return (
    <svg className="pt-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path className="draw" pathLength={1} d="M8 22h38v32H8zM8 30h38" />
      <path className="draw gold" pathLength={1} style={{ ["--d" as string]: ".3s" }} d="M14 8h44v8H14zM20 8v4M26 8v5M32 8v4M38 8v5M44 8v4M50 8v5" />
      <path className="draw" pathLength={1} style={{ ["--d" as string]: ".55s" }} d="M46 36l10 4v12l-10 4M50 44h.01" />
    </svg>
  );
}
function BalesIcon() {
  return (
    <svg className="pt-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path className="draw" pathLength={1} d="M7 34h23v22H7zM34 34h23v22H34zM20 12h24v22H20z" />
      <path className="draw gold" pathLength={1} style={{ ["--d" as string]: ".4s" }} d="M14 34v22M23 34v22M41 34v22M50 34v22M27 12v22M37 12v22" />
    </svg>
  );
}

const POINTS = [
  { icon: <LoomIcon />, title: "Made on our looms", text: "Production runs in our own unit, so you buy at a manufacturer's price." },
  { icon: <SpecIcon />, title: "Woven to your specification", text: "Sizes, GSM, colours and borders set by you, with private-label packing under your brand." },
  { icon: <BalesIcon />, title: "One order, many lines", text: "As traders too, we add what we don't weave to the same consignment." },
];

export default function Mill() {
  return (
    <section className="mill" id="mill" aria-labelledby="mill-title">
      <LiveBand />
      <div className="wrap mill-inner">
        <div className="head">
          <h2 id="mill-title">A working mill in Solapur&apos;s weaving belt</h2>
          <p>
            We weave in our own unit at MIDC, Akkalkot Road, and trade alongside it. You deal directly with the people who
            run the looms, so questions get answers and changes get made.
          </p>
        </div>
        <div className="points">
          {POINTS.map((p) => (
            <Reveal className="point" key={p.title} threshold={0.5}>
              {p.icon}
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </Reveal>
          ))}
        </div>
        <p className="gi">
          Solapur chaddars and Solapur terry towels both carry Geographical Indication tags, a mark of the city&apos;s weaving
          tradition.
        </p>
      </div>
    </section>
  );
}
