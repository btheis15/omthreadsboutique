"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ExpressPay } from "@/app/(site)/checkout/ExpressPay";
import type { ProductExpress } from "@/lib/payments";
import { Bold } from "@/components/Bold";
import { Price } from "@/components/Price";
import { formatPrice } from "@/lib/site";
import { makeT } from "@/lib/site-text";
import { CloseIcon, MinusIcon, PlusIcon } from "../icons";
import { ProductImage } from "../ProductImage";
import type { FreeGiftOffer } from "@/lib/free-gift";
import { FreeGift, GiftGuard, giftLine } from "./FreeGift";
import { cart, useCart } from "./store";

export function CartDrawer({ freeShippingThreshold, text, freeGift = null, express = null }: { freeShippingThreshold: number; text?: Record<string, string>; freeGift?: FreeGiftOffer | null; express?: ProductExpress | null }) {
  const t = makeT(text);
  const { items, open, subtotal, count, gift } = useCart();
  // Apple Pay / Google Pay for the whole bag, beside Checkout, only while the drawer is open (Stripe.js loads then).
  // The free gift is optional: it rides along when a color is picked, and never holds the button back.
  const [wallet, setWallet] = useState(false);
  const giftDue = Boolean(freeGift && count >= freeGift.minItems);
  const expressShown = Boolean(express && open && items.length > 0);
  const expressLines = [...items.map((i) => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })), ...(giftDue && gift ? [giftLine(gift)] : [])];
  const expressCents = items.reduce((n, i) => n + Math.round(i.price * 100) * i.qty, 0);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const remaining = freeShippingThreshold - subtotal;
  // Free shipping is for US-shipped orders; the hint is hidden only when every piece ships from India (a mixed bag still has US pieces).
  const hasIndia = items.length > 0 && items.every((i) => i.fromIndia);
  const progress = freeShippingThreshold > 0 ? Math.min(1, subtotal / freeShippingThreshold) : 0;

  return (
    <div className={`fixed inset-0 z-50 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <GiftGuard offer={freeGift} />
      <div
        className={`absolute inset-0 bg-ink/40 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={() => cart.close()}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-ivory shadow-2xl transition-transform duration-300 ease-soft ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4 md:px-6">
          <h2 className="text-2xl">Your cart {count > 0 && <span className="text-muted">({count})</span>}</h2>
          <button
            type="button"
            className="-mr-2 grid size-11 place-items-center"
            aria-label="Close cart"
            onClick={() => cart.close()}
            tabIndex={open ? 0 : -1}
          >
            <CloseIcon />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-display text-2xl">{t("cartEmptyTitle")}</p>
            <p className="text-muted">{t("cartEmptyBody")}</p>
            <Link href="/shop" className="btn btn-primary" onClick={() => cart.close()} tabIndex={open ? 0 : -1}>
              {t("cartEmptyButton")}
            </Link>
          </div>
        ) : (
          <>
            {freeShippingThreshold > 0 && !hasIndia && (
              <div className="border-b border-line bg-sand px-4 py-3 text-center text-sm md:px-6">
                {remaining > 0 ? (
                  <Bold text={t("cartAwayFree", { amount: formatPrice(remaining) })} />
                ) : (
                  <>{t("cartUnlockedFree")}</>
                )}
                <div className="mx-auto mt-2 h-1 max-w-xs overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-marigold to-accent transition-[width] duration-700 ease-soft"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
            {freeGift && <FreeGift offer={freeGift} paid={count} focusable={open} className="mx-4 mt-3 md:mx-6" />}
            <ul className="divide-y divide-line px-4 md:px-6">
              {items.map((item, i) => (
                <li
                  key={item.key}
                  className="flex gap-4 py-4 transition duration-500 ease-soft"
                  style={{
                    transitionDelay: open ? `${150 + i * 60}ms` : "0ms",
                    opacity: open ? 1 : 0,
                    transform: open ? "none" : "translateX(16px)",
                  }}
                >
                  <Link
                    href={`/product/${item.slug}`}
                    onClick={() => cart.close()}
                    tabIndex={open ? 0 : -1}
                    className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-md bg-sand"
                  >
                    <ProductImage image={item.image} sizes="80px" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <p className="text-[0.95rem] leading-snug">
                        {item.title}
                        {item.option && <span className="block text-sm text-muted">{item.option}</span>}
                        {item.fromIndia && <span className="block text-xs text-muted">Ships from India</span>}
                      </p>
                      <p className="shrink-0 text-right font-medium">
                        <Price price={item.price * item.qty} className="flex-wrap justify-end gap-x-1.5" />
                      </p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center rounded-full border border-line">
                        <button
                          type="button"
                          className="grid size-9 place-items-center"
                          aria-label={`Decrease quantity of ${item.title}`}
                          onClick={() => cart.setQty(item.key, item.qty - 1)}
                          tabIndex={open ? 0 : -1}
                        >
                          <MinusIcon size={16} />
                        </button>
                        <span className="w-6 text-center text-sm" aria-live="polite">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          className="grid size-9 place-items-center disabled:opacity-40"
                          aria-label={`Increase quantity of ${item.title}`}
                          onClick={() => cart.setQty(item.key, item.qty + 1)}
                          disabled={item.maxQty !== undefined && item.qty >= item.maxQty}
                          tabIndex={open ? 0 : -1}
                        >
                          <PlusIcon size={16} />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="text-sm text-muted underline underline-offset-4"
                        onClick={() => cart.remove(item.key)}
                        tabIndex={open ? 0 : -1}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            </div>
            <div className="border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-6">
              <div className="mb-1 flex justify-between text-lg">
                <span>Subtotal</span>
                <span className="font-medium">{formatPrice(subtotal)}</span>
              </div>
              <p className="mb-3 text-sm text-muted">{freeShippingThreshold < 1 || (remaining <= 0 && !hasIndia) ? "Free US shipping. Tax, if any, is added at checkout." : t("cartShipTaxNote")}</p>
              {freeGift && count >= freeGift.minItems && !gift && (
                <p className="mb-3 rounded-lg bg-zari-light/30 px-3 py-2 text-center text-sm font-medium" role="status">
                  <span aria-hidden="true">🎁</span> {t("cartGiftPickFirst")}
                </p>
              )}
              {/* Like the product page: an outlined Checkout beside the solid Apple Pay button once the wallet is showing. */}
              <div className={wallet && expressShown ? "grid grid-cols-2 items-start gap-3" : ""}>
                <Link
                  href="/checkout"
                  className={`btn w-full ${wallet && expressShown ? "btn-outline border-2" : "btn-primary"}`}
                  onClick={() => cart.close()}
                  tabIndex={open ? 0 : -1}
                >
                  Checkout
                </Link>
                {expressShown && express && (
                  <ExpressPay bare publishableKey={express.publishableKey} lines={expressLines} openingCents={expressCents} countries={express.countries} onAvailable={setWallet} />
                )}
              </div>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
