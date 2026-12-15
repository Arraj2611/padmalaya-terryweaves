import type { CSSProperties, Ref } from "react";
import { imgSrc } from "@/lib/catalogue";

type Props = {
  base: string; w: number; h: number; alt: string; sizes: string;
  className?: string; priority?: boolean; style?: CSSProperties; imgRef?: Ref<HTMLImageElement>;
};

/** A catalogue render with its 160, 480 and 960 px WebP files. */
export default function Pic({ base, w, h, alt, sizes, className, priority, style, imgRef }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      className={className}
      src={imgSrc(base, 960)}
      srcSet={`${imgSrc(base, 160)} 160w, ${imgSrc(base, 480)} 480w, ${imgSrc(base, 960)} 960w`}
      sizes={sizes}
      width={w}
      height={h}
      alt={alt}
      loading={priority ? undefined : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      style={style}
    />
  );
}
