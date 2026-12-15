"use client";
// The sample slip, kept in this browser so a shortlist survives a reload. Storage can be blocked or hold anything:
// reading drops what it doesn't recognise, and writing quietly gives up.
import { useCallback, useEffect, useState } from "react";
import type { Item } from "@/lib/catalogue";
import { REF_KEY, REF_RE, SLIP_KEY, SLIP_MAX, newRef, parseSlip, type SlipLine } from "@/lib/slip";

const save = (s: SlipLine[]) => {
  try {
    localStorage.setItem(SLIP_KEY, JSON.stringify(s));
  } catch {
    /* private mode or storage full: the slip still works for this visit */
  }
};

export function useSlip(items: Readonly<Record<string, Item>>) {
  const [slip, setSlip] = useState<SlipLine[]>([]);
  const [ref, setRef] = useState("");
  useEffect(() => {
    let r = "";
    try {
      r = localStorage.getItem(REF_KEY) ?? "";
      if (!REF_RE.test(r)) localStorage.setItem(REF_KEY, (r = newRef()));
    } catch {
      r = newRef();
    }
    setRef(r);
  }, []);
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(SLIP_KEY);
    } catch {
      raw = null;
    }
    setSlip(parseSlip(raw, items));
  }, [items]);
  const change = useCallback((f: (s: SlipLine[]) => SlipLine[]) => {
    setSlip((s) => {
      const next = f(s);
      save(next);
      return next;
    });
  }, []);
  /** Tells the lead tracker that this list was taken to WhatsApp. Runs as the link opens, and never holds it up. */
  const record = useCallback((lines: readonly SlipLine[], who: { name?: string; phone?: string } = {}) => {
    if (!ref || !lines.length) return;
    try {
      const body = JSON.stringify({ ref, ...who, slip: lines.map(({ id, shade, hex, sizes, qty }) => ({ id, shade, hex, sizes, qty })) });
      void fetch("/api/slip", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    } catch {
      /* WhatsApp still opens */
    }
  }, [ref]);
  return {
    slip, slipRef: ref, record,
    addLine: useCallback((l: SlipLine) => change((s) => (s.length >= SLIP_MAX ? s : [...s, l])), [change]),
    removeLine: useCallback((i: number) => change((s) => s.filter((_, j) => j !== i)), [change]),
    setQty: useCallback((i: number, qty: string) => change((s) => s.map((l, j) => (j === i ? { ...l, qty: qty.slice(0, 12) } : l))), [change]),
  };
}
