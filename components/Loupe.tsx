"use client";
import { useEffect, useRef } from "react";
import { mountLoupe } from "@/lib/loupe";

export default function Loupe() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => mountLoupe(ref.current!), []);
  return (
    <div className="loupe" ref={ref} aria-hidden="true">
      <canvas />
      <canvas className="yarn" />
    </div>
  );
}
