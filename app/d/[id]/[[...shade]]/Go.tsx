"use client";
import { useEffect } from "react";

/** Opens the design in the catalogue, leaving no extra step behind the Back button. */
export default function Go({ href, name }: { href: string; name: string }) {
  useEffect(() => {
    location.replace(href);
  }, [href]);
  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
      <a href={href} className="btn">Open {name} in the catalogue</a>
    </main>
  );
}
