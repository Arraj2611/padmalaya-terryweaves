"use client";
// A small button for something you can't take back with a tap: the first tap asks, the second does it.
import { useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";

export default function AskTwice({ children, ask, busy, className = "", label }: { children: ReactNode; ask: string; busy: string; className?: string; label?: string }) {
  const [sure, setSure] = useState(false);
  const { pending } = useFormStatus();
  useEffect(() => {
    if (!sure || pending) return;
    const t = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(t);
  }, [sure, pending]);
  return (
    <button type="submit" className={`${className}${sure ? " is-sure" : ""}`} aria-label={sure ? ask : label} title={label}
      onClick={(e) => {
        if (pending || !sure) e.preventDefault();
        if (!pending) setSure(true);
      }}>
      {pending ? busy : sure ? ask : children}
    </button>
  );
}
