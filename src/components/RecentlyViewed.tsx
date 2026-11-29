"use client";

import { useEffect, useState, type ReactNode } from "react";
import { recentCards } from "@/components/recent-actions";

const KEY = "omthreads-recent-v1";
const MAX = 12;

function read(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];
  } catch {
    return [];
  }
}

/**
 * Remembers this product page in the browser (slugs only, newest first) and, below "You may also love", shows the
 * other pieces the shopper looked at. Nothing is drawn until there is something to show, so the page never jumps.
 * `skip` = slugs already on the page (this piece and the related row).
 */
export function RecentlyViewed({ slug, skip, heading }: { slug: string; skip: string[]; heading: string }) {
  const [cards, setCards] = useState<ReactNode[]>([]);
  const skipKey = skip.join(",");

  useEffect(() => {
    const before = read();
    try {
      window.localStorage.setItem(KEY, JSON.stringify([slug, ...before.filter((s) => s !== slug)].slice(0, MAX)));
    } catch {
      // storage full or blocked: the row simply stays empty
    }
    let live = true;
    if (before.length)
      recentCards(before, [slug, ...(skipKey ? skipKey.split(",") : [])])
        .then((c) => live && setCards(c))
        .catch(() => {});
    return () => {
      live = false;
    };
  }, [slug, skipKey]);

  if (!cards.length) return null;
  return (
    <section className="mt-20">
      <h2 className="container-page mb-6 text-3xl">{heading}</h2>
      <ul className="no-scrollbar container-page flex scroll-px-4 snap-x snap-mandatory md:scroll-px-8 gap-3 overflow-x-auto pb-2 md:gap-6">{cards}</ul>
    </section>
  );
}
