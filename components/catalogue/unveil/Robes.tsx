"use client";
// Bath robes: one robe on a brass hook, in every cloth. It swings in on its hanger; then steam rises from the hem and the
// cloth changes behind it (looped terry, waffle, sheared terry) while the glass beside it shows the threads changing.
// Last, cream soaks up from the hem. Pointing at a robe, or picking White or Cream, changes it at once.
import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { Item } from "@/lib/catalogue";
import { countWord } from "@/lib/catalogue-overrides";
import { loadImage } from "@/lib/reveal";
import ItemCard from "../ItemCard";
import { reducedMotion, useUnveil } from "./useUnveil";

type Look = { i: number; cream: boolean };
const robeSrc = (id: string, cream: boolean) => `/catalogue/st-${id}${cream ? "-cream" : ""}.webp`;
const lensSrc = (id: string, cream: boolean) => `/catalogue/lens-${id}${cream ? "-cream" : ""}.webp`;
const same = (a: Look, b: Look) => a.i === b.i && a.cream === b.cream;

const STEAM = 1.5; // seconds for the steam to climb the robe
const SOAK = 1.7; // seconds for the cream to climb it
const HOLD = 1.5; // seconds each robe rests on the tour
const PUFFS = [[2, 0.04], [17, -0.03], [33, 0.05], [47, -0.01]]; // left %, and how far each runs ahead of the front

export default function Robes({ items, sizes }: { items: readonly Item[]; sizes: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLImageElement>(null), nextRef = useRef<HTMLImageElement>(null);
  const lensRef = useRef<HTMLImageElement>(null), lensNextRef = useRef<HTMLImageElement>(null);
  const [look, setLook] = useState<Look>({ i: 0, cream: false });
  const on = useRef<Look>(look), want = useRef<Look>(look);
  const busy = useRef(false), timer = useRef(0), alive = useRef(true), tl = useRef<gsap.core.Timeline | null>(null);

  /** Changes the robe to the look asked for; if another is asked for meanwhile, changes to that next. */
  const change = useCallback(async () => {
    if (busy.current || same(want.current, on.current)) return;
    busy.current = true;
    const to = want.current, cloth = to.i !== on.current.i, id = items[to.i].id;
    const base = baseRef.current!, next = nextRef.current!, lens = lensRef.current!, lensNext = lensNextRef.current!;
    const el = ref.current!, swing = el.querySelector(".cat-robe-swing")!, puffs = [...el.querySelectorAll<HTMLElement>(".cat-puff")];
    setLook(to);
    const settle = () => {
      base.src = next.src;
      lens.src = lensNext.src;
      on.current = to;
      // keep the new picture on top until the one underneath has it too, so nothing blinks
      void Promise.all([base.decode(), lens.decode()]).catch(() => {}).then(() => {
        gsap.set([next, lensNext], { display: "none" });
        base.style.maskImage = base.style.webkitMaskImage = "";
        gsap.set(puffs, { opacity: 0 });
        busy.current = false;
        if (alive.current) void change();
      });
    };
    try {
      const robe = robeSrc(id, to.cream), tile = lensSrc(id, to.cream);
      await Promise.all([loadImage(robe), loadImage(tile)]);
      next.src = robe;
      lensNext.src = tile;
      await Promise.all([next.decode(), lensNext.decode()]).catch(() => {});
      if (!alive.current) return;
      if (reducedMotion()) return settle();
      const s = { p: 0 }, soft = cloth ? 16 : 7, R = base.offsetHeight, top = (el.querySelector("button")!).offsetTop, lift = -el.querySelector<HTMLElement>(".cat-robe-steam")!.offsetTop;
      const draw = () => {
        const y = 100 + soft - s.p * (100 + 2 * soft); // the front, in % of the robe from the top
        const mask = `linear-gradient(transparent ${(y - soft).toFixed(2)}%, #000 ${(y + soft).toFixed(2)}%)`;
        next.style.maskImage = next.style.webkitMaskImage = mask;
        // the glass looks at the chest: its cloth turns as the front goes by
        const g = Math.min(1, Math.max(0, (62 - y) / 46)) * 130 - 15;
        lensNext.style.maskImage = lensNext.style.webkitMaskImage = `linear-gradient(transparent ${(85 - g).toFixed(1)}%, #000 ${(115 - g).toFixed(1)}%)`;
        if (!cloth) return;
        puffs.forEach((p, k) => {
          const yy = lift + top + (y / 100 - PUFFS[k][1]) * R - p.offsetHeight / 2;
          p.style.transform = `translate3d(${(Math.sin(s.p * 5 + k * 2) * 12).toFixed(1)}px, ${yy.toFixed(1)}px, 0) scale(${(0.85 + 0.4 * Math.sin(Math.PI * s.p) + 0.06 * k).toFixed(3)})`;
          p.style.opacity = (Math.min(1, s.p * 5, (1 - s.p) * 3.2) * 0.96).toFixed(3);
        });
      };
      draw();
      gsap.set([next, lensNext], { display: "block" });
      tl.current = gsap.timeline({ onComplete: settle })
        .to(s, { p: 1, duration: cloth ? STEAM : SOAK, ease: "sine.inOut", onUpdate: draw });
      if (cloth)
        tl.current
          .to(swing, { rotate: 1.1, duration: 0.5, ease: "sine.inOut" }, 0.1)
          .to(swing, { rotate: -0.7, duration: 0.55, ease: "sine.inOut" }, 0.6)
          .to(swing, { rotate: 0, duration: 0.45, ease: "sine.inOut" }, 1.15);
    } catch {
      busy.current = false; // a picture didn't load: keep the robe as it is
      want.current = on.current;
      setLook(on.current);
    }
  }, [items]);

  const stopTour = () => clearTimeout(timer.current);
  const ask = (to: Look) => {
    stopTour();
    want.current = to;
    void change();
  };
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      tl.current?.kill();
    };
  }, []);

  useUnveil(ref, (el) => {
    const swing = el.querySelector(".cat-robe-swing")!, base = baseRef.current!, glass = el.querySelector(".cat-robe-glass")!, puffs = el.querySelectorAll(".cat-puff");
    // once through the cloths and then cream, while the robe is on screen and nobody has picked one or opened a sheet
    const step = () => {
      const r = el.getBoundingClientRect(), w = want.current;
      if (r.bottom < 0 || r.top > innerHeight || document.documentElement.classList.contains("cat-lock") || w.cream) return;
      want.current = w.i < items.length - 1 ? { i: w.i + 1, cream: false } : { i: w.i, cream: true };
      void change();
      timer.current = window.setTimeout(step, (STEAM + HOLD) * 1000);
    };
    return {
      hide() {
        gsap.set(swing, { opacity: 0 });
        gsap.set(glass, { opacity: 0 });
      },
      play() {
        const go = () => {
          gsap.timeline()
            .fromTo(swing, { opacity: 0, y: 46, rotate: 0 }, { opacity: 1, y: -7, duration: 0.6, ease: "power2.out" })
            .to(swing, { y: 0, duration: 0.2, ease: "power2.in" }, 0.6) // onto the hook
            .fromTo(swing, { rotate: 5 }, { rotate: 0, duration: 2.1, ease: "elastic.out(1.15, .26)", immediateRender: false }, 0.74)
            .fromTo(glass, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.5)" }, 1.15);
          gsap.set(puffs, { opacity: 0 });
          timer.current = window.setTimeout(step, (1.75 + HOLD) * 1000);
        };
        if (base.complete) go();
        else {
          base.addEventListener("load", go, { once: true });
          base.addEventListener("error", go, { once: true });
        }
      },
    };
  });

  const it = items[look.i], shade = look.cream ? "Cream" : "White";
  return (
    <div className="cat-split cat-robes">
      <div>
        <div ref={ref} className="cat-stage cat-robe-stage" data-unveil="robes">
          <span className="cat-hook" aria-hidden="true" />
          <button type="button" data-open={it.id} data-shade={look.cream ? "Cream" : undefined} aria-label={`Open ${it.name} in ${shade.toLowerCase()}`} onClick={stopTour}>
            <span className="cat-robe-swing">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={baseRef} src={robeSrc(items[0].id, false)} width={720} height={1714} alt={`A ${shade.toLowerCase()} bath robe on a wooden hanger: ${it.pile.toLowerCase()}`} loading="lazy" decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={nextRef} className="cat-robe-next" alt="" aria-hidden="true" />
            </span>
          </button>
          <span className="cat-robe-steam" aria-hidden="true">{PUFFS.map(([l]) => <span key={l} className="cat-puff" style={{ left: `${l}%` }} />)}</span>
          <span className="cat-robe-glass" aria-hidden="true">
            <span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={lensRef} src={lensSrc(items[0].id, false)} alt="" loading="lazy" decoding="async" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={lensNextRef} className="cat-robe-next" alt="" />
            </span>
          </span>
          <p className="cat-robe-tag" aria-hidden="true"><span>On the hook</span>{it.name}<small>{it.pile}, {shade.toLowerCase()}</small></p>
        </div>
      </div>
      <div>
        <div className="cat-copy">
          <h3 className="cat-sub cat-sub-top">One robe, {countWord(items.length)} {items.length > 1 ? "cloths" : "cloth"}</h3>
          <p>Looped terry, waffle weave or sheared terry, each in white or cream, with a shawl collar, belt and two patch pockets. Tap a robe to see its threads up close.</p>
          <div className="cat-robe-shades" role="group" aria-label="Robe colour">
            {[false, true].map((cream) => (
              <button key={String(cream)} type="button" aria-pressed={look.cream === cream} onClick={() => ask({ i: want.current.i, cream })}>
                <i style={{ background: cream ? "#EADBBE" : "#F1F0EC" }} />{cream ? "Cream" : "White"}
              </button>
            ))}
          </div>
        </div>
        <div className="cat-cards cat-cards-3 cat-bath-cards cat-robe-cards" id="cat-cards-robes">
          {items.map((r, i) => (
            <div key={r.id} className={i === look.i ? "is-on" : undefined} onPointerEnter={(e) => e.pointerType === "mouse" && ask({ i, cream: want.current.cream })}
              onFocus={(e) => e.target.matches(":focus-visible") && ask({ i, cream: want.current.cream })} onClick={stopTour}>
              <ItemCard it={r} sizes={sizes} shade={look.cream ? "Cream" : undefined} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
