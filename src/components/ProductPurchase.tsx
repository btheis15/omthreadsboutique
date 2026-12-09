"use client";

import { WarmthMeter } from "./WarmthMeter";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { giftPhrase, type FreeGiftOffer } from "@/lib/free-gift";
import type { Product, ProductVariant } from "@/lib/types";
import type { ProductExpress } from "@/lib/payments";
import { INDIA_PRODUCT_NOTE, SELECT_VARIANT_EVENT, SHOW_IMAGE_EVENT, defaultVariant, hasOptions, lowStockLeft, variantAvailable, variantCompareAt, shipsFromIndia, variantLabel, variantPrice } from "@/lib/variants";
import { variantNamed } from "@/lib/ad-landing";
import { AddToCart, StickyBuyBar } from "./AddToCart";
import { Price } from "./Price";
import { ProductExpressBuy } from "./ProductExpressBuy";
import { Reveal } from "./ProductInfo";
import { ReturnIcon, TruckIcon } from "./icons";

const ClockIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);

/**
 * Price, stock and the buy buttons, with the option picker for a product
 * that comes in options (e.g. three colours). Each option has its own stock:
 * a sold-out colour says "Sold out", and the others stay available.
 */
const noSubscribe = () => () => {};

export function ProductPurchase({ product, onSiteCheckout, express = null, giftOffer = null, sizeText = null, sizeBlock = null, reassure = null, afterBuy = null }: { sizeText?: string | null; sizeBlock?: React.ReactNode; afterBuy?: React.ReactNode; reassure?: { freeShip: string | null; returns: string; ships: string } | null; product: Product; onSiteCheckout: boolean; express?: ProductExpress | null; giftOffer?: FreeGiftOffer | null }) {
  const withOptions = hasOptions(product);
  // Opened from a printed tag (/p/<code> → ?option=<id>): that option is chosen, e.g. the colour on the tag.
  // Read after the page loads (the page itself is the same for everyone), until the shopper picks another.
  const optionId = useSyncExternalStore(noSubscribe, () => new URLSearchParams(window.location.search).get("option"), () => null);
  // Opened from the home Featured carousel (?color=Light%20Pink): that color, when it exists and can be bought.
  const colorName = useSyncExternalStore(noSubscribe, () => new URLSearchParams(window.location.search).get("color"), () => null);
  const named = colorName ? variantNamed(product, colorName) : undefined;
  const tagged = (optionId ? product.variants?.find((v) => v.id === optionId) : undefined) ?? (named && variantAvailable(named) ? named : undefined);
  const [picked, setSelected] = useState<string[] | null>(null);
  // True once Apple Pay / Google Pay is really showing on this device (then the two buy buttons sit side by side).
  const [wallet, setWallet] = useState(false);
  const selected = picked ?? tagged?.values ?? defaultVariant(product)?.values ?? [];
  const variant = withOptions ? product.variants!.find((v) => v.values.every((x, i) => x === selected[i])) : undefined;
  const taggedImage = tagged?.image?.url;
  useEffect(() => {
    if (taggedImage) window.dispatchEvent(new CustomEvent(SHOW_IMAGE_EVENT, { detail: { url: taggedImage } }));
  }, [taggedImage]);

  // The gallery shows the videos made for the picked color.
  const selectedKey = selected.join("\u0000");
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(SELECT_VARIANT_EVENT, { detail: { values: selectedKey ? selectedKey.split("\u0000") : [] } }));
  }, [selectedKey]);

  const choose = (kind: number, value: string) => {
    const next = [...selected];
    next[kind] = value;
    // Keep the other choices if that combination exists; otherwise pick the closest one that can be bought.
    const exact = product.variants!.find((v) => v.values.every((x, i) => x === next[i]));
    const fallback =
      product.variants!.find((v) => v.values[kind] === value && variantAvailable(v)) ??
      product.variants!.find((v) => v.values[kind] === value);
    const chosen = exact ?? fallback;
    if (!chosen) return;
    setSelected(chosen.values);
    if (chosen.image?.url) window.dispatchEvent(new CustomEvent(SHOW_IMAGE_EVENT, { detail: { url: chosen.image.url } }));
  };

  const price = variantPrice(product, variant);
  const stock = variant ? variant.stock : product.stock;
  const left = lowStockLeft(stock);

  return (
    <>
      {/* Price, its "N% off" tag and the sale's end date on one line, so the story below stays on the first screen. */}
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2 md:mt-3">
        <span key={price} className="price-swap">
          <Price price={price} compareAt={variantCompareAt(product, variant)} className="text-xl font-medium" />
        </span>
        {product.saleEndsOn && (
          <span className="text-sm text-sale">
            · ends {new Date(`${product.saleEndsOn}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
      </p>
      {/* One quiet facts row: size and warmth. The to-scale drawing opens from a small text link. */}
      {(sizeText || product.warmth) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[1rem]">
          {sizeText && <span className="font-medium">{sizeText}</span>}
          {sizeText && product.warmth && (
            <span aria-hidden="true" className="text-muted">
              ·
            </span>
          )}
          {product.warmth && <WarmthMeter warmth={product.warmth} hint={false} />}
        </div>
      )}
      {sizeBlock && (
        <Reveal label="See how big it is" openLabel="Hide the size picture" className="-mt-1">
          {sizeBlock}
        </Reveal>
      )}

      <div className="tint-surface mt-5 rounded-2xl border p-4 shadow-[0_6px_24px_-14px_rgba(40,30,20,0.28)] md:p-5">
      {withOptions &&
        product.options!.map((name, kind) => (
          <OptionPicker
            key={name}
            name={name}
            kind={kind}
            product={product}
            selected={selected}
            onChoose={(value) => choose(kind, value)}
          />
        ))}

      {left !== null && (
        <p className="mt-3 text-sm text-accent">
          Only {left} left{variant ? ` in ${variantLabel(variant)}` : ""}
        </p>
      )}

      <p className="mt-4 text-[1rem] leading-relaxed text-ink/85">{product.shortDescription}</p>
      <div id="buy-buttons" className="mt-5">
        {/* Add to cart and, when this device has a wallet, Apple Pay / Google Pay side by side, both pills of the same height. */}
        <div className={wallet ? "grid grid-cols-2 items-start gap-3" : ""}>
          {/* Like Etsy: an outlined Add to cart beside the solid Apple Pay button. */}
          <AddToCart product={product} variant={variant} onSiteCheckout={onSiteCheckout} besideWallet={wallet} />
          {onSiteCheckout && <ProductExpressBuy product={product} variant={variant} express={express} onAvailable={setWallet} />}
        </div>
        {afterBuy}
        <ul className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-sm text-ink/80">
          {shipsFromIndia(product, variant) ? (
            <li className="font-medium text-zari">{INDIA_PRODUCT_NOTE}</li>
          ) : (
            reassure && (
              <>
                {reassure.freeShip && (
                  <li className="flex items-center gap-1.5">
                    <TruckIcon size={16} /> {reassure.freeShip}
                  </li>
                )}
                <li className="flex items-center gap-1.5">
                  <ReturnIcon size={16} /> {reassure.returns}
                </li>
                <li className="flex items-center gap-1.5">
                  <ClockIcon /> {reassure.ships}
                </li>
              </>
            )
          )}
        </ul>
        {giftOffer && (
          <p className="mt-2 text-center text-sm text-zari">
            <span aria-hidden="true">🎁 </span>Buy {giftOffer.minItems}+, get a {giftPhrase(giftOffer.label)}
            {giftOffer.endsOn && ` · through ${new Date(`${giftOffer.endsOn}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })}`}
          </p>
        )}
      </div>
      </div>
      <StickyBuyBar product={product} variant={variant} onSiteCheckout={onSiteCheckout} />
    </>
  );
}

function OptionPicker({
  name,
  kind,
  product,
  selected,
  onChoose,
}: {
  name: string;
  kind: number;
  product: Product;
  selected: string[];
  onChoose: (value: string) => void;
}) {
  const variants = product.variants!;
  const values = [...new Set(variants.map((v) => v.values[kind]))];
  // A value can be bought if some option with it (and the other choices made) isn't sold out.
  const matchesOthers = (v: ProductVariant) => v.values.every((x, i) => i === kind || x === selected[i]);
  const available = (value: string) =>
    variants.some((v) => v.values[kind] === value && variantAvailable(v) && (product.options!.length === 1 || matchesOthers(v)));

  const rowRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number; ready: boolean } | null>(null);
  const current = selected[kind];
  // The ink pill slides to the chosen chip; re-measured when the row wraps differently.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      const el = Array.from(row.querySelectorAll<HTMLElement>("[data-chip]")).find((b) => b.dataset.chip === current);
      if (!el) return;
      setPill((old) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, ready: old !== null }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    return () => ro.disconnect();
  }, [current]);

  return (
    <fieldset className="mb-4 last:mb-4">
      <legend className="float-left mb-3 flex w-full items-baseline justify-between gap-3 text-sm">
        <span className="text-muted">Choose your {name.toLowerCase()}</span>
        <span key={current} className="price-swap font-display text-[1.05rem] text-ink">{current}</span>
      </legend>
      <div ref={rowRef} className="relative clear-both flex flex-wrap gap-2" role="radiogroup" aria-label={name}>
        {pill && (
          <span
            aria-hidden="true"
            className="chip-pill pointer-events-none absolute top-0 left-0 rounded-full bg-ink"
            style={{ transform: `translate(${pill.x}px, ${pill.y}px)`, width: pill.w, height: pill.h, transition: pill.ready ? undefined : "none" }}
          />
        )}
        {values.map((value) => {
          const isOn = current === value;
          const canBuy = available(value);
          return (
            <button
              key={value}
              type="button"
              role="radio"
              data-chip={value}
              aria-checked={isOn}
              aria-label={canBuy ? value : `${value}, sold out`}
              onClick={() => onChoose(value)}
              className={`relative min-h-11 rounded-full border px-4 text-[0.95rem] transition-[color,border-color,transform] duration-300 [transition-timing-function:var(--ease-spring)] active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100 ${
                isOn ? "border-ink text-ivory" : "border-line bg-ivory hover:border-ink"
              } ${canBuy ? "" : "text-muted"} ${isOn && !canBuy ? "!text-ivory/75" : ""}`}
            >
              {value}
              {/* Said in words, as on Etsy, and the other choices stay available. */}
              {!canBuy && <span className="ml-1.5 text-[0.7rem] uppercase tracking-wider">Sold out</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
