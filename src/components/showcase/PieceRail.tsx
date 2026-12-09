"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ProductImage } from "@/components/ProductImage";
import type { ProductImage as Img } from "@/lib/types";

export type RailPiece = { slug: string; title: string; image?: Img };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The showcase's bottom rail for the product page: ‹ › buttons, "03 / 19" with a thin progress bar, and round
 * thumbnails. Every thumbnail and arrow is a real link to that piece (shareable, crawlable), tagged with a
 * transition type so the page glides in the direction of travel (see the `vt-*` rules in globals.css).
 */
export function PieceRail({ pieces, current, className = "" }: { pieces: RailPiece[]; current: string; className?: string }) {
  const n = pieces.length;
  const index = Math.max(0, pieces.findIndex((p) => p.slug === current));
  const prev = index > 0 ? pieces[index - 1] : pieces[n - 1];
  const next = index < n - 1 ? pieces[index + 1] : pieces[0];
  const rail = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);

  // Center the active thumbnail (the strip, not the page, scrolls). Skipped while the rail is display:none.
  useEffect(() => {
    const el = rail.current;
    const on = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !on || !el.clientWidth) return;
    el.scrollLeft = on.offsetLeft - el.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, [current]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    // Click the real link so its transition type and prefetch behave exactly like a pointer click.
    root.current?.querySelector<HTMLAnchorElement>(e.key === "ArrowLeft" ? "[data-rail-prev]" : "[data-rail-next]")?.click();
  };

  if (n < 2) return null;
  return (
    <div ref={root} role="group" aria-roledescription="carousel" aria-label="More pieces to explore" onKeyDown={onKey} className={`flex items-center gap-3 md:gap-5 ${className}`}>
      <div className="hidden gap-2 md:flex">
        <Link href={`/product/${prev.slug}`} data-rail-prev transitionTypes={["nav-back"]} aria-label={`Previous piece: ${prev.title}`} className="sc-arrow">
          ‹
        </Link>
        <Link href={`/product/${next.slug}`} data-rail-next transitionTypes={["nav-forward"]} aria-label={`Next piece: ${next.title}`} className="sc-arrow">
          ›
        </Link>
      </div>
      <div className="w-24 shrink-0 md:w-32">
        <p className="font-display text-lg tabular-nums md:text-xl">
          {pad(index + 1)} <span className="text-muted">/ {pad(n)}</span>
        </p>
        <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-ink/15">
          <div className="h-full rounded-full bg-ink" style={{ width: `${((index + 1) / n) * 100}%` }} />
        </div>
      </div>
      <div ref={rail} className="no-scrollbar sc-rail -mx-1 flex min-w-0 flex-1 gap-3 overflow-x-auto px-3 py-2.5">
        {pieces.map((p, i) => {
          const on = i === index;
          return (
            <Link
              key={p.slug}
              href={`/product/${p.slug}`}
              aria-label={p.title}
              aria-current={on ? "true" : undefined}
              transitionTypes={[i < index ? "nav-back" : "nav-forward"]}
              className={`relative size-14 shrink-0 overflow-hidden rounded-full bg-sand transition-[transform,box-shadow] duration-500 [transition-timing-function:var(--ease-spring)] md:size-12 ${on ? "scale-[1.15] shadow-[0_0_0_2px_var(--color-ivory),0_0_0_4px_var(--color-ink)]" : "opacity-80 hover:scale-105 hover:opacity-100"}`}
            >
              <ProductImage image={p.image} sizes="48px" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
