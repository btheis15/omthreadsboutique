"use client";

import { useState } from "react";
import type { EtsyReview } from "@/lib/types";
import { Stars } from "./Stars";

const month = (d: string) => {
  const t = Date.parse(`${d}T12:00:00Z`);
  return Number.isNaN(t) ? "" : new Date(t).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
};

/** The newest Etsy review written about this piece, near the price: three lines, with "Read more" for a longer one. */
export function ProductEtsyReview({ review }: { review: EtsyReview }) {
  const [open, setOpen] = useState(false);
  const long = review.text.length > 160;
  const when = month(review.date);
  return (
    <figure className="mt-3 rounded-lg bg-sand px-3 py-2 text-sm">
      <Stars rating={review.rating} className="text-base" />
      <blockquote className={`italic ${open ? "" : "line-clamp-3"}`}>“{review.text.trim()}”</blockquote>
      {long && (
        <button type="button" className="mt-1 underline underline-offset-4" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
      <figcaption className="mt-1 text-muted">Etsy review of this piece{when && ` · ${when}`}</figcaption>
    </figure>
  );
}
