"use client";
// The sample slip, kept in this browser so a shortlist survives a reload. Storage can be blocked or hold anything:
// reading drops what it doesn't recognise, and writing quietly gives up.
import { useCallback, useEffect, useState } from "react";
import type { Item } from "@/lib/catalogue";
import { SLIP_KEY, SLIP_MAX, parseSlip, type SlipLine } from "@/lib/slip";

const save = (s: SlipLine[]) => {
  try {
    localStorage.setItem(SLIP_KEY, JSON.stringify(s));
  } catch {
    /* private mode or storage full: the slip still works for this visit */
  }
};

export function useSlip(items: Readonly<Record<string, Item>>) {
  const [slip, setSlip] = useState<SlipLine[]>([]);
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
  return {
    slip,
    addLine: useCallback((l: SlipLine) => change((s) => (s.length >= SLIP_MAX ? s : [...s, l])), [change]),
    removeLine: useCallback((i: number) => change((s) => s.filter((_, j) => j !== i)), [change]),
    setQty: useCallback((i: number, qty: string) => change((s) => s.map((l, j) => (j === i ? { ...l, qty: qty.slice(0, 12) } : l))), [change]),
  };
}
