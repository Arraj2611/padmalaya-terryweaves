"use client";
// "How an order runs", woven as you scroll: the four steps are warp threads, and a gold weft passes
// over and under them, carried by a shuttle. On phones the thread runs down the side instead.
import { useEffect, useRef } from "react";
import { addTask, kick } from "@/lib/ticker";
import { prefersReduced } from "@/lib/weave";

const STEPS: [string, string][] = [
  ["Enquiry", "Share the product, size, GSM and quantity. We reply with price and lead time."],
  ["Approval", "We confirm design, colours and packing, with a sample where you need one."],
  ["Weaving", "Your order is woven, finished and checked piece by piece."],
  ["Dispatch", "Packed to your requirement and sent with transport details."],
];
const POSTS = [150, 450, 750, 1050];
const MIDY = 124;

// a gentle wave that crosses every warp post at mid-height and arches between them
const WEFT = (() => {
  const pts = Array.from({ length: 51 }, (_, i) => {
    const x = -12 + i * 25;
    return [x, MIDY - 34 * Math.sin((Math.PI * (x - 150)) / 300)] as [number, number];
  });
  let d = `M${pts[0][0]} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    d += `Q${x1} ${y1.toFixed(1)} ${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return `${d}L${lx} ${ly.toFixed(1)}`;
})();

export default function Process() {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const steps = Array.from(root.querySelectorAll<HTMLElement>(".step"));
    if (prefersReduced()) {
      root.classList.add("woven");
      steps.forEach((s) => s.classList.add("on"));
      return;
    }
    root.classList.add("armed");
    // Scroll-scrubbed progress, eased towards the scroll position. (Hand-rolled rather than GSAP
    // ScrollTrigger, which keeps a requestAnimationFrame loop running forever and so repaints the page
    // every frame even when nothing moves.)
    const wide = matchMedia("(min-width: 900px)");
    let set: (p: number) => void = () => {};
    let trigger: Element = root, startAt = 0.8, endAt = 0.3, tau = 230;
    const st = { cur: 0, target: 0 };

    function arm() {
      if (wide.matches) {
        const svg = svgRef.current!;
        const paths = Array.from(svg.querySelectorAll<SVGPathElement>(".weft"));
        const guide = paths[0], shuttle = svg.querySelector<SVGGElement>(".p-shuttle")!;
        const len = guide.getTotalLength();
        trigger = svg; startAt = 0.8; endAt = 0.3; tau = 230;
        set = (p) => {
          const off = String(1 - p);
          for (const el of paths) el.style.strokeDashoffset = off;
          const a = guide.getPointAtLength(len * p), b = guide.getPointAtLength(Math.min(len, len * p + 2));
          const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
          shuttle.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${ang.toFixed(1)})`);
          shuttle.style.opacity = p > 0.004 && p < 0.992 ? "1" : "0";
          steps.forEach((s, i) => s.classList.toggle("on", a.x >= POSTS[i] - 14));
        };
      } else {
        const list = listRef.current!, fill = fillRef.current!;
        trigger = list; startAt = 0.75; endAt = 0.6; tau = 200;
        set = (p) => {
          fill.style.transform = `scaleY(${p.toFixed(4)})`;
          const reach = p * list.offsetHeight;
          steps.forEach((s) => s.classList.toggle("on", reach >= s.offsetTop + 8));
        };
      }
      st.cur = st.target = measure();
      set(st.cur);
    }

    function measure() {
      const r = trigger.getBoundingClientRect(), vh = innerHeight;
      const span = (startAt - endAt) * vh + r.height;
      return Math.max(0, Math.min(1, (startAt * vh - r.top) / Math.max(1, span)));
    }

    const task = (dt: number) => {
      const d = st.target - st.cur;
      if (Math.abs(d) < 0.0005) {
        if (st.cur !== st.target) set((st.cur = st.target));
        return false;
      }
      st.cur += d * (1 - Math.exp(-dt / tau));
      set(st.cur);
      return true;
    };
    const onScroll = () => {
      const t = measure();
      if (t !== st.target) {
        st.target = t;
        kick();
      }
    };
    arm();
    const removeTask = addTask(task);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    wide.addEventListener("change", arm);
    return () => {
      removeTask();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      wide.removeEventListener("change", arm);
      root.classList.remove("armed");
    };
  }, []);

  return (
    <section className="block process" id="process" aria-labelledby="process-title">
      <div className="wrap" ref={rootRef}>
        <div className="head">
          <h2 id="process-title">How an order runs</h2>
          <p>Every detail is confirmed in writing before the looms start, so what reaches you matches what you approved.</p>
        </div>
        <svg className="cross" ref={svgRef} viewBox="0 0 1200 240" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="post-g" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#1B2763" />
              <stop offset=".3" stopColor="#2F408F" />
              <stop offset=".48" stopColor="#5465B6" />
              <stop offset=".66" stopColor="#2D3D8B" />
              <stop offset="1" stopColor="#18224F" />
            </linearGradient>
            <clipPath id="over-posts">
              <rect x={POSTS[0] - 30} y="0" width="60" height="240" />
              <rect x={POSTS[2] - 30} y="0" width="60" height="240" />
            </clipPath>
          </defs>
          {/* weft first, so it runs behind posts 2 and 4 */}
          <path className="weft weft-base" pathLength={1} d={WEFT} />
          <path className="weft weft-hi" pathLength={1} d={WEFT} />
          {POSTS.map((x, i) => (
            <g key={x} className="post">
              <rect x={x - 16} y="40" width="32" height="178" rx="16" fill="url(#post-g)" />
              <circle cx={x} cy="34" r="22" className="post-num" />
              <text x={x} y="35" textAnchor="middle" dominantBaseline="central">{i + 1}</text>
            </g>
          ))}
          {/* the same weft again, shown only where it passes over posts 1 and 3 */}
          <g clipPath="url(#over-posts)">
            <path className="weft weft-base" pathLength={1} d={WEFT} />
            <path className="weft weft-hi" pathLength={1} d={WEFT} />
          </g>
          <g className="p-shuttle" style={{ opacity: 0 }}>
            <ellipse cx="0" cy="7" rx="26" ry="3.5" fill="rgba(16,23,63,.18)" />
            <path d="M-30 0Q-18-8 0-7T30 0Q18 8 0 7T-30 0Z" fill="#9A6530" />
            <rect x="-15" y="-3.2" width="30" height="6.4" rx="3.2" fill="#3A220B" />
            <rect x="-12" y="-2.2" width="24" height="4.4" rx="2.2" fill="#E7C47A" />
          </g>
        </svg>
        <div className="steps-wrap">
          <span className="rail" aria-hidden="true">
            <span className="rail-fill" ref={fillRef} />
          </span>
          <ol className="steps" ref={listRef}>
            {STEPS.map(([h, t], i) => (
              <li className="step" key={h}>
                <span className="num" aria-hidden="true">{i + 1}</span>
                <h3>{h}</h3>
                <p>{t}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
