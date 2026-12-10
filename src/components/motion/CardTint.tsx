"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { useImageTint } from "@/lib/tint";

/**
 * The soft panel behind a product card: tinted from the card's own photo (it
 * fades in once the color is read), lifts on hover, presses in on tap, and
 * rises in with the grid's scroll reveal (outer wrapper carries data-reveal
 * and a per-card delay; the inner link carries the hover/press motion so the
 * two transforms never fight).
 */
export function CardTint({
  href,
  src,
  index,
  children,
}: {
  href: string;
  /** First photo url; the tint is sampled from it. */
  src?: string;
  index: number;
  children: ReactNode;
}) {
  const tint = useImageTint(src);
  return (
    <div
      data-reveal
      // 2 columns on phones, 3-4 from md: the delay steps follow the row position.
      className="row-span-7 grid grid-rows-subgrid gap-y-0 [--i:var(--i-sm)] md:[--i:var(--i-md)]"
      style={{ "--i-sm": index % 2, "--i-md": index % 4 } as CSSProperties}
    >
      <Link
        href={href}
        className="tint-surface group row-span-7 grid grid-rows-subgrid gap-y-0 rounded-2xl border p-2 shadow-[0_1px_0_rgba(35,49,66,0.04)] [transition:translate_400ms_var(--ease-spring),scale_400ms_var(--ease-spring),box-shadow_500ms_var(--ease-soft),--tint_0.9s_var(--ease-soft)] active:scale-[0.98] motion-safe:hover:-translate-y-1 hover:shadow-[0_16px_32px_-18px_rgba(35,49,66,0.4)] motion-reduce:transition-none md:p-2.5"
        style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
      >
        {children}
      </Link>
    </div>
  );
}
