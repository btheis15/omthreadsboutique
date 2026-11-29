"use client";

import Link from "next/link";
import { formatPrice } from "@/lib/site";
import { splitLinks, type ChatProduct } from "@/lib/chat-format";

/** Message text with tappable links. Plain React text, so anything the sender typed stays escaped. */
export function Linkified({ text, mine }: { text: string; mine: boolean }) {
  return (
    <>
      {splitLinks(text).map((p, i) =>
        p.href ? (
          <a key={i} href={p.href} target="_blank" rel="noopener noreferrer nofollow" className={`underline underline-offset-2 ${mine ? "text-ivory" : "text-accent-dark"}`}>
            {p.text}
          </a>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

export function Bubble({ text, mine, tail }: { text: string; mine: boolean; tail: boolean }) {
  return (
    <p
      className={`max-w-[85%] whitespace-pre-wrap break-words rounded-[1.25rem] px-4 py-2.5 text-[1.0625rem] leading-snug ${
        mine ? `bg-ink text-ivory ${tail ? "rounded-br-md" : ""}` : `bg-sand text-ink ${tail ? "rounded-bl-md" : ""}`
      }`}
    >
      <Linkified text={text} mine={mine} />
    </p>
  );
}

/** A product Brian sent: photo, name, price. The whole card opens the product page. */
export function ProductCard({ product, onOpen }: { product: ChatProduct; onOpen: () => void }) {
  const { slug, title, price, compareAtPrice, image } = product;
  return (
    <Link
      href={`/product/${encodeURIComponent(slug)}`}
      onClick={onOpen}
      className="block w-[16.5rem] max-w-[85%] overflow-hidden rounded-[1.25rem] border border-line bg-white text-ink shadow-sm transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <div className="aspect-[4/3] w-full bg-sand">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.url} alt={image.alt} loading="lazy" className="h-full w-full object-cover" />
        )}
      </div>
      <div className="space-y-1 px-4 py-3">
        <p className="text-[1.0625rem] leading-snug font-medium">{title}</p>
        <p className="flex items-baseline gap-2 text-[1.0625rem]">
          <span className={compareAtPrice ? "font-semibold text-sale" : "font-semibold"}>{formatPrice(price)}</span>
          {compareAtPrice && <s className="text-base text-muted">{formatPrice(compareAtPrice)}</s>}
        </p>
        <p className="pt-1 text-base font-medium text-accent-dark underline underline-offset-4">View this item</p>
      </div>
    </Link>
  );
}

export function TypingDots() {
  return (
    <div className="space-y-1">
      <div className="flex w-16 items-center justify-center gap-1.5 rounded-[1.25rem] rounded-bl-md bg-sand px-4 py-4" aria-hidden="true">
        {[0, 0.2, 0.4].map((d) => (
          <span key={d} className="chat-dot h-2.5 w-2.5 rounded-full bg-muted" style={{ animationDelay: `${d}s` }} />
        ))}
      </div>
      <p className="px-1 text-sm text-muted" role="status">
        Brian is typing…
      </p>
    </div>
  );
}
