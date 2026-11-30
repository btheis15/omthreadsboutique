import { Analytics } from "@vercel/analytics/next";
import { ViewTransition } from "react";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MetaPixel } from "@/components/MetaPixel";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { SaleBanner } from "@/components/SaleBanner";
import { PartnerRef } from "@/components/PartnerRef";
import { productExpress } from "@/lib/payments";
import { catalogSource, getCheckout, getLists, getMenus, getProducts, getSettings, getTextOverrides } from "@/lib/catalog";
import { giftOffer } from "@/lib/free-gift";
import { friendlyType } from "@/lib/friendly";
import { makeT } from "@/lib/site-text";
import { carriedCrafts, typesWithProducts } from "@/lib/lists";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, products, checkout, lists, text, menus, express] = await Promise.all([
    getSettings(),
    getProducts(),
    getCheckout(),
    getLists(),
    getTextOverrides(),
    getMenus(),
    productExpress(),
  ]);
  const t = makeT(text);
  const freeShipLine = settings.freeShippingThreshold > 0 ? (settings.freeShippingThreshold < 1 ? t("promiseFreeShippingAll") : `Free US shipping on orders $${settings.freeShippingThreshold}+`) : null;
  const crafts = carriedCrafts(lists, products).map(({ value, label }) => ({ value, label }));
  // Only types that have pieces appear in the nav and footer.
  const categories = typesWithProducts(lists, products).map(({ slug, plural, value }) => ({ slug, title: friendlyType(value, plural) }));
  return (
    <>
      {/* Shared shapes referenced from CSS (e.g. the `arch` utility). */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="mehrab" clipPathUnits="objectBoundingBox">
          <path d="M0,1 L0,0.36 C0,0.2 0.2,0.11 0.36,0.07 C0.44,0.05 0.48,0.03 0.5,0 C0.52,0.03 0.56,0.05 0.64,0.07 C0.8,0.11 1,0.2 1,0.36 L1,1 Z" />
        </clipPath>
      </svg>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-ivory"
      >
        Skip to content
      </a>
      {catalogSource === "sample" && (
        <div className="bg-marigold px-4 py-1.5 text-center text-xs font-medium text-ink md:text-sm">
          Preview mode: showing sample products. Connect the admin to show your own (see ADMIN_GUIDE.md).
        </div>
      )}
      {/* During a sale the free-shipping line rides inside the sale banner: one banner, nothing cut off. */}
      {settings.saleBanner && <SaleBanner {...settings.saleBanner} shipping={freeShipLine ?? undefined} />}
      {/* Phones: free shipping and the announcement share one strip, so the page starts higher on a small screen. */}
      {!settings.saleBanner && settings.freeShippingThreshold > 0 && settings.announcement && (
        <div className="truncate bg-marigold px-3 py-1.5 text-center text-[11px] font-medium tracking-wide text-ink md:hidden">
          {settings.freeShippingThreshold < 1 ? t("promiseFreeShippingAll") : `Free US shipping $${settings.freeShippingThreshold}+`} <span aria-hidden="true">·</span> {settings.announcement}
        </div>
      )}
      {!settings.saleBanner && settings.freeShippingThreshold > 0 && (
        <div className={`bg-marigold px-4 py-1.5 text-center text-xs font-medium tracking-wide text-ink md:text-sm ${settings.announcement ? "max-md:hidden" : ""}`}>
          {settings.freeShippingThreshold < 1 ? t("promiseFreeShippingAll") : `Free US shipping on orders $${settings.freeShippingThreshold}+`}
        </div>
      )}
      {settings.announcement && (
        <div className={`bg-indigo-deep px-4 py-2 text-center text-xs tracking-wide text-ivory/90 md:text-sm ${settings.freeShippingThreshold > 0 || settings.saleBanner ? "max-md:hidden" : ""}`}>
          <span className="font-deva mr-2 text-zari-light">ॐ</span>
          {settings.announcement}
        </div>
      )}
      <Header crafts={crafts} categories={categories} menu={menus.header} />
      <ViewTransition default="none" update="page">
        <main id="main">{children}</main>
      </ViewTransition>
      <Footer settings={settings} categories={categories} partnersOpen={Boolean(checkout?.mode === "live" && checkout.partners)}
        t={t}
        text={text}
        menu={menus.footer}
      />
      <CartDrawer freeShippingThreshold={settings.freeShippingThreshold} text={text} freeGift={giftOffer(checkout?.freeGift, products)} express={express} />
      <ChatWidget />
      <RevealObserver />
      <PartnerRef />
      <MetaPixel pixelId={settings.metaPixelId} />
      <Analytics />
    </>
  );
}
