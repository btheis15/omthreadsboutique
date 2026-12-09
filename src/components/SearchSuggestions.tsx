"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/site";
import type { ProductImage as Img } from "@/lib/types";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";

export type Suggestion = {
  slug: string;
  title: string;
  image?: Img;
  price: number;
  compareAt?: number;
  from: boolean;
};

/** Fetches matches once the shopper pauses typing (2+ letters). */
export function useSuggestions(query: string) {
  const q = query.trim();
  const [state, setState] = useState<{ q: string; results: Suggestion[] }>({ q: "", results: [] });

  useEffect(() => {
    if (q.length < 2) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ctl.signal })
        .then((r) => (r.ok ? r.json() : { results: [] }))
        .then((d: { results: Suggestion[] }) => setState({ q, results: d.results }))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [q]);

  // Results for an older query are never shown against a newer one.
  const ready = q.length >= 2 && state.q === q;
  return { q, results: ready ? state.results : [], ready };
}

/** DOM id of suggestion i, so the input can point at it with aria-activedescendant. */
export const suggestionId = (id: string, i: number) => `${id}-${i}`;

/**
 * The list under the search box. The input owns the keyboard, so this only
 * renders rows; `active` is the highlighted index (-1 = none).
 */
export function SearchSuggestions({
  id,
  q,
  results,
  ready,
  active,
  onHover,
}: {
  id: string;
  q: string;
  results: Suggestion[];
  ready: boolean;
  active: number;
  onHover: (i: number) => void;
}) {
  if (!ready) return null;
  return (
    // Capped to the visible viewport so it clears a phone keyboard, and scrolls inside.
    <div className="mt-2 max-h-[min(55dvh,28rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white shadow-lg">
      {results.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted">No pieces match “{q}” yet.</p>
      ) : (
        <ul id={id} role="listbox" aria-label="Suggestions">
          {results.map((r, i) => (
            <li key={r.slug} role="option" id={suggestionId(id, i)} aria-selected={i === active}>
              <Link
                href={`/product/${r.slug}`}
                onMouseEnter={() => onHover(i)}
                className={`flex items-center gap-3 px-3 py-2 ${i === active ? "bg-sand" : ""}`}
              >
                <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-sand">
                  <ProductImage image={r.image} sizes="48px" />
                </span>
                <span className="min-w-0 flex-1 text-[0.95rem] leading-snug">{r.title}</span>
                {r.from ? (
                  <span className="shrink-0 text-sm font-medium">From {formatPrice(r.price)}</span>
                ) : (
                  <Price price={r.price} compareAt={r.compareAt} className="shrink-0 text-sm font-medium" />
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href={`/shop?q=${encodeURIComponent(q)}`}
        className="block border-t border-line px-4 py-3 text-sm font-medium text-accent"
      >
        See all results for “{q}”
      </Link>
    </div>
  );
}
