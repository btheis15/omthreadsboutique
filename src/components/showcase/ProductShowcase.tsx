"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddToCart } from "@/components/AddToCart";
import { Price } from "@/components/Price";
import { ProductImage } from "@/components/ProductImage";
import { WarmthMarks } from "@/components/WarmthMeter";
import { WARMTH } from "@/lib/warmth";
import { leadImage } from "@/lib/photos";
import { sampleTint, useImageTint } from "@/lib/tint";
import { defaultVariant, hasOptions, listingCompareAt, lowStockLeft, priceRange, variantAvailable, variantCompareAt, variantLabel, variantPrice } from "@/lib/variants";
import type { ProductImage as Img } from "@/lib/types";
import type { ShowcaseItem } from "./showcase-data";

type Props = {
  items: ShowcaseItem[];
  onSiteCheckout: boolean;
  /** Piece shown first (default 0). */
  initialIndex?: number;
  /** Accessible name, and an optional small heading above the stage. */
  label?: string;
  heading?: string;
  /** When set, the active piece's slug is kept in `?<syncParam>=<slug>` (history.replaceState) and read on load. */
  syncParam?: string;
  /** The shop's free-shipping rule (settings.freeShippingThreshold): 0 = none, under 1 = all orders, else the order minimum. */
  freeShippingThreshold?: number;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const ADMIN = /^\/media\/([0-9a-f-]{36})\/\d+\.webp$/;
const warm = (src?: string) => {
  if (!src) return;
  const m = ADMIN.exec(src);
  const i = new Image();
  i.src = m ? `/media/${m[1]}/1080.webp` : src;
};

type Layer = { index: number; image?: Img; key: number };

export function ProductShowcase({ items, onSiteCheckout, initialIndex = 0, label = "Pieces to explore", heading, syncParam, freeShippingThreshold = 0, className = "" }: Props) {
  const n = items.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(initialIndex, 0), Math.max(n - 1, 0)));
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [dir, setDir] = useState<1 | -1>(1);
  const [tick, setTick] = useState(0);
  const [leaving, setLeaving] = useState<Layer | null>(null);
  const [slide, setSlide] = useState(true);
  const stage = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const keyN = useRef(0);

  const item = items[index];
  const product = item?.product;
  const variants = product && hasOptions(product) ? product.variants!.filter(variantAvailable) : [];
  const variant = product && hasOptions(product) ? (product.variants!.find((v) => v.id === picked[product.id]) ?? product.variants!.find((v) => v.id === item.variantId && variantAvailable(v)) ?? defaultVariant(product)) : undefined;
  const photo: Img | undefined = variant?.image?.url ? variant.image : leadImage(product?.images);
  const tint = useImageTint(photo?.url);

  // What is on screen now, so a change can slide the old one out.
  const shown = useRef<Layer>({ index, image: photo, key: 0 });
  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const show = useCallback(
    (next: number, d: 1 | -1, slideIt: boolean) => {
      clearTimeout(timer.current);
      const prev = shown.current;
      const reduce = reduced();
      setDir(d);
      setSlide(slideIt);
      setIndex(next);
      setTick((t) => t + 1);
      if (!reduce && prev.image) {
        setLeaving({ ...prev, key: ++keyN.current });
        timer.current = setTimeout(() => setLeaving(null), 650);
      } else setLeaving(null);
    },
    [],
  );

  const go = useCallback(
    (to: number, d?: 1 | -1) => {
      if (!n) return;
      const next = ((to % n) + n) % n;
      if (next === index) return;
      show(next, d ?? (to > index ? 1 : -1), true);
    },
    [n, index, show],
  );
  const step = (d: 1 | -1) => go(index + d, d);

  // Variant photo change: gentle cross-fade, no slide.
  const pickVariant = (id: string) => {
    if (!product) return;
    const prev = shown.current;
    setPicked((p) => ({ ...p, [product.id]: id }));
    const v = product.variants!.find((x) => x.id === id);
    if (v?.image?.url && v.image.url !== prev.image?.url && !reduced()) {
      clearTimeout(timer.current);
      setSlide(false);
      setLeaving({ ...prev, key: ++keyN.current });
      timer.current = setTimeout(() => setLeaving(null), 450);
    }
  };

  // Keep `shown` in step with what is rendered (after paint, so `prev` above is the old one).
  useEffect(() => {
    shown.current = { index, image: photo, key: shown.current.key };
  }, [index, photo]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // URL sync.
  useEffect(() => {
    if (!syncParam) return;
    const slug = new URLSearchParams(window.location.search).get(syncParam);
    const i = slug ? items.findIndex((x) => x.product.slug === slug) : -1;
    if (i >= 0 && i !== index) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIndex(i);
      setTick((t) => t + 1);
    }
    // read once on load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const first = useRef(true);
  useEffect(() => {
    if (!syncParam || !product) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.set(syncParam, product.slug);
    window.history.replaceState(window.history.state, "", url);
  }, [syncParam, product]);

  // Announce, preload neighbors and warm their colors.
  useEffect(() => {
    if (!n) return;
    for (const d of [1, -1, 2]) {
      const p = items[(((index + d) % n) + n) % n]?.product;
      const src = leadImage(p?.images)?.url;
      if (src) {
        warm(src);
        void sampleTint(src);
      }
    }
  }, [index, n, items, product]);

  // Rail: keep the active thumb centered.
  useEffect(() => {
    const box = rail.current;
    const el = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !el) return;
    box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: reduced() ? "auto" : "smooth" });
  }, [index]);

  const onKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  };
  const down = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - d.y)) step(dx < 0 ? 1 : -1);
  };

  if (!product) return null;
  const price = variant ? variantPrice(product, variant) : priceRange(product).min;
  const compare = variant ? variantCompareAt(product, variant) : hasOptions(product) ? listingCompareAt(product) : product.compareAtPrice;
  const range = priceRange(product);
  const left = lowStockLeft(variant ? variant.stock : product.stock);
  const freeShip = freeShippingThreshold > 0 && (freeShippingThreshold < 1 || price >= freeShippingThreshold);
  const from = hasOptions(product) && range.min !== range.max;
  const dx = { "--dx": dir } as React.CSSProperties;
  const rise = (i: number) => ({ "--n": i }) as React.CSSProperties;

  return (
    <section
      ref={stage}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKey}
      style={tint ? ({ "--tint": tint } as React.CSSProperties) : undefined}
      className={`sc-stage tint-stage relative overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${className}`}
    >
      <p className="sr-only" aria-live="polite">
        {`Piece ${index + 1} of ${n}: ${product.title}`}
      </p>

      {/* The big faint word */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[34%] hidden -translate-y-1/2 select-none overflow-hidden text-center md:block">
        <div key={`w${tick}`} className={`sc-word font-display whitespace-nowrap text-[clamp(8rem,20vw,18rem)] leading-none tracking-tight text-ink/[0.05] uppercase ${slide ? "" : "sc-noslide"}`} style={dx}>
          {item.word}
        </div>
      </div>

      <div className="relative mx-auto flex max-w-[96rem] flex-col px-4 pt-4 pb-3 md:h-[min(860px,calc(100svh-8rem))] md:min-h-[600px] md:px-8 md:pt-8 md:pb-5">
        {heading && <p className="eyebrow mb-3 hidden md:block">{heading}</p>}
        <div className="grid flex-1 grid-cols-1 items-center gap-4 md:min-h-0 md:grid-cols-[minmax(0,1fr)_auto_minmax(18rem,22rem)] md:gap-10 lg:gap-14">
          {/* Photo */}
          <div className="md:col-start-2 md:row-start-1">
            <div
              onPointerDown={down}
              onPointerUp={up}
              onPointerCancel={() => (drag.current = null)}
              onDragStart={(e) => e.preventDefault()}
              style={{ touchAction: "pan-y" }}
              className="relative mx-auto aspect-[4/5] h-[min(42svh,370px)] cursor-grab overflow-hidden rounded-2xl bg-sand shadow-[0_30px_60px_-30px_rgb(35_49_66/0.45)] select-none active:cursor-grabbing md:h-[min(62svh,560px)]"
            >
              {leaving && (
                <div key={`o${leaving.key}`} className={`sc-layer ${slide ? "sc-out" : "sc-fade-out"}`} style={dx}>
                  <ProductImage image={leaving.image} sizes="(min-width: 768px) 560px, 100vw" />
                </div>
              )}
              <div key={`i${photo?.url ?? ""}:${index}:${tick}`} className={`sc-layer ${leaving ? (slide ? "sc-in" : "sc-fade-in") : ""}`} style={dx}>
                <ProductImage image={photo} sizes="(min-width: 768px) 560px, 100vw" preload={index === initialIndex} />
              </div>
              {/* Phone: next/previous and the count sit on the photo itself, so nothing needs a scroll. */}
              <button type="button" onClick={() => step(-1)} aria-label="Previous piece" className="sc-arrow sc-arrow-photo left-2 md:hidden">
                ‹
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next piece" className="sc-arrow sc-arrow-photo right-2 md:hidden">
                ›
              </button>
              <p className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-ink/60 px-2.5 py-0.5 text-xs tabular-nums text-ivory backdrop-blur-sm md:hidden">
                {index + 1} / {n}
              </p>
            </div>
          </div>

          {/* Words */}
          <div key={`t${tick}`} className="min-w-0 md:col-start-1 md:row-start-1">
            <p className="eyebrow sc-rise" style={rise(0)}>
              {pad(index + 1)} —— {item.eyebrow.join(" · ")}
            </p>
            <h2
              className={`sc-rise mt-2 font-display leading-[1.05] text-balance break-words md:mt-4 md:min-h-0 ${
                product.title.length > 36
                  ? "text-2xl md:text-[2rem] xl:text-[2.4rem]"
                  : "text-3xl md:text-[2.6rem] xl:text-[3.25rem]"
              }`}
              style={rise(1)}
            >
              {product.title}
            </h2>
            <p className="sc-rise mt-3 line-clamp-3 hidden max-w-md md:block text-base text-ink/80 md:mt-5" style={rise(2)}>
              {product.shortDescription}
            </p>
            {item.tags.length > 0 && (
              <ul className="sc-rise mt-4 hidden flex-wrap gap-2 md:flex" style={rise(3)}>
                {item.tags.map((t) => (
                  <li key={t} className="rounded-full border border-ink/25 px-3 py-1 text-sm">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <div className="sc-rise mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 md:mt-6" style={rise(4)}>
              <p className="text-xl md:text-2xl">
                {from && !picked[product.id] && <span className="eyebrow mr-2 align-middle">From</span>}
                <Price price={from && !picked[product.id] ? range.min : price} compareAt={from && !picked[product.id] ? listingCompareAt(product) : compare} />
              </p>
              <Link href={`/product/${product.slug}`} className="text-sm underline underline-offset-4 hover:text-accent">
                See this piece →
              </Link>
            </div>
          </div>

          {/* Panel */}
          <div className="md:col-start-3 md:row-start-1">
            <div className="tint-panel overflow-hidden rounded-2xl border p-4 md:p-6">
              <div key={`p${tick}`} className="sc-panel space-y-4">
                <div className="hidden md:block">
                  {product.options?.[0] && variants.length > 1 && <p className="eyebrow">{product.options[0]}</p>}
                  <p className="mt-1 font-display text-xl leading-tight">{product.title}</p>
                </div>
                {variants.length > 1 && (
                  <div role="radiogroup" aria-label={product.options?.join(" / ") ?? "Option"} className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1 md:flex-wrap md:overflow-visible">
                    {variants.map((v) => {
                      const on = v.id === variant?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => pickVariant(v.id)}
                          className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-[background-color,color,border-color,transform] duration-300 [transition-timing-function:var(--ease-spring)] active:scale-95 ${on ? "border-ink bg-ink text-ivory" : "border-ink/25 bg-ivory/70 hover:border-ink"}`}
                        >
                          {variantLabel(v)}
                        </button>
                      );
                    })}
                  </div>
                )}
                <dl className="hidden space-y-2 text-sm md:block">
                  {product.dimensions && (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted">Size</dt>
                      <dd className="text-right">{product.dimensions}</dd>
                    </div>
                  )}
                  {product.warmth && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-muted">Warmth</dt>
                      <dd className="flex items-center gap-2">
                        <WarmthMarks warmth={product.warmth} size={12} />
                        {WARMTH[product.warmth].label}
                      </dd>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between gap-3 md:flex">
                    <dt className="text-muted">{from && !variant ? "From" : "Price"}</dt>
                    <dd className="text-lg">
                      <Price price={price} compareAt={compare} />
                    </dd>
                  </div>
                </dl>
                <AddToCart product={product} variant={variant} onSiteCheckout={onSiteCheckout} />
                {(left !== null || freeShip) && (
                  <p className="flex flex-wrap items-center justify-center gap-x-3 text-center text-sm">
                    {left !== null && <span className="font-medium text-sale">Only {left} left</span>}
                    {freeShip && <span className="text-ink/75">Free US shipping</span>}
                  </p>
                )}
                <div className="md:hidden">
                  <p className="line-clamp-3 text-sm text-ink/80">{product.shortDescription}</p>
                  {item.tags.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {item.tags.map((t) => (
                        <li key={t} className="rounded-full border border-ink/25 px-2.5 py-0.5 text-xs">
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rail */}
        <div className="mt-2 hidden items-center gap-5 md:flex">
          <div className="hidden gap-2 md:order-1 md:flex">
            <button type="button" onClick={() => step(-1)} aria-label="Previous piece" className="sc-arrow">
              ‹
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next piece" className="sc-arrow">
              ›
            </button>
          </div>
          <div ref={rail} className="no-scrollbar sc-rail md:order-3 -mx-1 flex min-w-0 flex-1 gap-3 overflow-x-auto px-3 py-3">
            {items.map((it, i) => {
              const on = i === index;
              return (
                <button
                  key={it.product.id}
                  type="button"
                  aria-label={it.product.title}
                  aria-current={on ? "true" : undefined}
                  onClick={() => go(i, i > index ? 1 : -1)}
                  className={`relative size-14 shrink-0 overflow-hidden rounded-full bg-sand transition-[transform,box-shadow] duration-500 [transition-timing-function:var(--ease-spring)] md:size-16 ${on ? "scale-[1.15] shadow-[0_0_0_2px_var(--color-ivory),0_0_0_4px_var(--color-ink)]" : "opacity-80 hover:scale-105 hover:opacity-100"}`}
                >
                  <ProductImage image={leadImage(it.product.images)} sizes="64px" />
                </button>
              );
            })}
          </div>
          <div className="w-24 shrink-0 text-right md:order-2 md:w-36 md:text-left">
            <p className="font-display text-lg tabular-nums md:text-xl">
              {pad(index + 1)} <span className="text-muted">/ {pad(n)}</span>
            </p>
            <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-ink/15">
              <div className="sc-progress h-full rounded-full bg-ink" style={{ width: `${((index + 1) / n) * 100}%` }} />
            </div>
            <p className="eyebrow mt-1.5 hidden !text-[0.625rem] md:block">Drag to explore</p>
          </div>
        </div>
      </div>
    </section>
  );
}
