import Link from "next/link";
import { isSoldOut } from "@/lib/catalog";
import { realFirst } from "@/lib/photos";
import type { Product } from "@/lib/types";
import { listingCompareAt, priceRange } from "@/lib/variants";
import { formatPrice } from "@/lib/site";
import { Price } from "../Price";
import { ProductImage } from "../ProductImage";
import { IdeaCardShell } from "./IdeaCardShell";

export type Idea = { id: string; board: string[]; title: string; text: string; image: string; slug: string; pinUrl: string };

/** First sentence of the pin text, whole. */
export function firstSentence(text: string) {
  return text.split(/(?<=[.!?])\s+(?=[A-Z"“])/)[0] ?? text;
}

export function IdeaCard({ idea, product, index }: { idea: Idea; product: Product; index: number }) {
  const soldOut = isSoldOut(product);
  const range = priceRange(product);
  const first = realFirst(product.images)[0];
  const sentence = firstSentence(idea.text);
  const href = `/product/${product.slug}`;
  return (
    <IdeaCardShell src={first?.url} index={index}>
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element -- Pinterest images are cross-origin; no remotePatterns on purpose */}
        <img
          src={idea.image}
          alt={idea.title}
          width={736}
          height={1104}
          loading={index < 4 ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover transition duration-[1400ms] ease-soft group-hover:scale-[1.06] motion-reduce:transition-none"
        />
        <a
          href={idea.pinUrl}
          target="_blank"
          rel="noopener"
          aria-label="Save on Pinterest"
          title="Save on Pinterest"
          className="absolute top-2 right-2 z-20 grid size-9 place-items-center rounded-full bg-ivory/90 text-ink shadow-sm transition [transition-timing-function:var(--ease-spring)] hover:scale-110 hover:text-accent active:scale-95"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 3h12v18l-6-4.5L6 21z" />
          </svg>
        </a>
      </div>
      <div className="mt-3 space-y-1.5 px-0.5 pb-0.5">
        <h3 className="font-display text-base leading-snug min-[380px]:text-[1.05rem] md:text-xl">{idea.title}</h3>
        {sentence !== idea.title && <p className="text-[0.9rem] leading-snug text-ink/80 md:text-[0.95rem]">{sentence}</p>}
        <div className="flex items-center gap-2.5 border-t border-line/70 pt-2.5">
          <span className="relative size-10 shrink-0 overflow-hidden rounded-full bg-sand">
            <ProductImage image={first} sizes="40px" />
          </span>
          <div className="min-w-0 flex-1 text-[0.9rem] leading-snug">
            <p className="font-medium">{product.title}</p>
            {soldOut ? (
              <p className="text-muted">Sold out</p>
            ) : (
              <p className="flex flex-wrap items-baseline gap-x-2">
                {range.min !== range.max ? (
                  <span className="font-medium">From {formatPrice(range.min)}</span>
                ) : (
                  <Price price={range.min} compareAt={listingCompareAt(product)} className="font-medium" />
                )}
                <span className="font-medium text-accent">Shop this →</span>
              </p>
            )}
          </div>
        </div>
      </div>
      {/* The whole card is one link: this overlay sits over everything except the Save button (z-20). */}
      <Link href={href} aria-label={`${idea.title}: shop ${product.title}`} className="absolute inset-0 z-10 rounded-2xl" />
    </IdeaCardShell>
  );
}
