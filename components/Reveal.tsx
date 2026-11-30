"use client";
// Adds the class "in" once its content scrolls into view, so CSS can draw it in.
import { useEffect, useRef, type ReactNode, type Ref } from "react";

export default function Reveal({
  as: Tag = "div",
  className = "",
  threshold = 0.3,
  children,
}: {
  as?: "div" | "ol" | "ul";
  className?: string;
  threshold?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("in");
      return;
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          el.classList.add("in");
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  const Comp = Tag as "div";
  return (
    <Comp ref={ref as Ref<HTMLDivElement>} className={`reveal ${className}`}>
      {children}
    </Comp>
  );
}
