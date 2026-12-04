# Jacquard Chart Unveiling Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the Jacquard chapter's shuttle weave with a design-chart-to-cloth unveiling.

**Architecture:** `components/catalogue/unveil/Loom.tsx` keeps its name and `data-unveil="loom"`, but its effect is rewritten. The repo folder can't delete files, so it is not renamed. Each step draws the image at a lower resolution on a 2D canvas, scales it back up unsmoothed, and adds gold grid lines with `source-atop`. GSAP times the steps, the cross-fade and the CSS sheen.

**Tech Stack:** React 19 client component, Canvas 2D, GSAP 3, CSS.

**Spec:** `docs/superpowers/specs/2026-12-03-catalogue-design.md` §18.

## Global Constraints
- Reduced motion: no unveiling at all, and the render shows at once. `useUnveil` already handles this.
- If the render fails to load, it is shown anyway (opacity 1), never left hidden.
- The sheen's mask uses the image's `currentSrc` only at play time, so nothing extra loads.

## Review Focus
1. Slow devices: if frames drop, steps may be skipped, but the end state is still the real render with the canvas hidden. Covered by `unveil_end`.
2. A failed image load: the render is shown and the canvas stays hidden.

### Task 1: Chart unveiling

**Files:**
- Modify:
  - `components/catalogue/unveil/Loom.tsx`
  - `components/catalogue/Chapter.tsx` (Jacquard heading and copy)
  - `app/catalogue/catalogue.css` (`.cat-loom canvas`, `.cat-sheen`)
  - Create: `lib/chart.ts` (`chartPalette(rgba, k = 5): RGB[]`, `chartColour(p, pal): RGB`, `isShadow(c): boolean`)
- Test:
  - `/home/claude/qa/cat_e2e.py::chart_unveil`
  - `lib/chart.test.ts`

- [ ] **Step 1: Write the e2e check `chart_unveil`.**
  - Scroll to the Jacquard stage, then poll the stage's canvas every 40 ms.
  - The median run of identical opaque pixels along a middle row must reach 8 px or more, which proves the chart squares.
  - After 2.5 s the `img` has opacity 1, the canvas has display `none`, and there is no `.cat-shuttle`.
- [ ] **Step 2: Run the check and watch it fail.** Run `python3 /home/claude/qa/cat_e2e.py chart_unveil`. Expected: FAIL (no chart squares).
- [ ] **Step 3: Rewrite `Loom.tsx`.**
  - The steps are `CELLS = [24, 12, 6, 3]`, `GRID = [0.6, 0.45, 0.3, 0.16]` and `STEP = 0.17` s.
  - The cross-fade takes 0.3 s.
  - Add `.cat-sheen` with mask = `currentSrc` and the class `cat-shine`.
  - Change the copy: the h3 becomes "From the design chart to the cloth".
- [ ] **Step 3b: Flat chart colours (added after the first film looked washed out).**
  - Write `lib/chart.test.ts` first and watch it fail on the old nearest-colour code: the palette must leave out a blue-cream blend, and a green-cream square must never come out maroon.
  - Then implement `lib/chart.ts`. The palette is the commonest colours of a 240 px copy, kept apart by a perceptual (redmean) distance of 72, skipping any that is only a blend of two already found. Each square takes whichever of the two colours it is mostly made of.
  - Ruling: the plain nearest colour was replaced. A square's average is a mix of ground and cream, and plain RGB distance sent green-and-cream mixes to maroon. If this is wrong, a future render with very different colours could pick a shade twice; the cost is that one step looks slightly off for 0.17 s.
- [ ] **Step 4: Run every check.** Run `npx tsc --noEmit && bash /home/claude/qa/serve.sh && python3 /home/claude/qa/cat_e2e.py all`. Expected: all PASS.
- [ ] **Step 5: Commit on the device.** Message: "Catalogue: Jacquard opens from its design chart".
