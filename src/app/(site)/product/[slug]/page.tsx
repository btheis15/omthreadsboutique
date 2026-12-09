import { ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LeafIcon, ShieldIcon } from "@/components/icons";
import { ProductGrid, productVtName } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductTint } from "@/components/motion/ProductTint";
import { PieceRail, type RailPiece } from "@/components/showcase/PieceRail";
import { PaymentMarks } from "@/components/PaymentMarks";
import { ProductPurchase } from "@/components/ProductPurchase";
import { TrackViewContent } from "@/components/TrackViewContent";
import { SizeFigure } from "@/components/SizeFigure";
import { ArtisanCard } from "@/components/ArtisanCard";
import { AboutPiece, DetailsGlance } from "@/components/ProductInfo";
import { parseInches } from "@/lib/kind-label";
import { Stars } from "@/components/Stars";
import { EtsyRatingLine } from "@/components/EtsyRatingLine";
import { ProductEtsyReview } from "@/components/ProductEtsyReview";
import { PartnerShareBar } from "@/components/partners/PartnerShareBar";
import { directVideoUrl, getCheckout, getLists, getProduct, getT, getProducts, getSettings, getTestimonials, getEtsyReviews, isSoldOut, relatedProducts } from "@/lib/catalog";
import { giftOffer } from "@/lib/free-gift";
import { liveCheckout, productExpress } from "@/lib/payments";
import { craftByValue, isWovenCraft, colorLabel, materialLabel, typeByValue } from "@/lib/lists";
import { formatPrice, site, siteUrl } from "@/lib/site";
import type { Product } from "@/lib/types";
import { defaultVariant, hasOptions, priceRange, variantAvailable } from "@/lib/variants";
import { kindLabel } from "@/lib/kind-label";
import { leadImage, realFirst } from "@/lib/photos";
import { WaysToWear, type WaysEntry } from "@/components/WaysToWear";
import waysManifest from "@/data/ways-to-wear.json";
import { RecentlyViewed } from "@/components/RecentlyViewed";

type Props = { params: Promise<{ slug: string }> };

export const revalidate = 300;

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  // The link-preview picture is drawn by opengraph-image.tsx next to this file.
  return {
    title: product.seoTitle ?? product.title,
    description: product.seoDescription ?? product.shortDescription,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: { title: product.title, description: product.shortDescription },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, all, settings, onSiteCheckout, express, lists, t, checkoutInfo, testimonials, etsyReviews] = await Promise.all([getProduct(slug), getProducts(), getSettings(), liveCheckout(), productExpress(), getLists(), getT(), getCheckout(), getTestimonials(), getEtsyReviews()]);
  if (!product) notFound();

  const category = typeByValue(lists, product.type);
  const related = relatedProducts(all, product);
  const craft = craftByValue(lists, product.craft);
  const rail = railPieces(all, product);
  const railIndex = rail.findIndex((p) => p.slug === product.slug);
  const railNode = <PieceRail pieces={rail} current={product.slug} />;

  const details = [
    craft && { label: "Craft", value: craft.label },
    product.origin && { label: "Made in", value: product.origin },
    product.material && { label: "Material", value: materialLabel(lists, product.material) },
    product.dimensions && { label: "Size", value: product.dimensions },
    product.colors.length && { label: "Color", value: product.colors.map((c) => colorLabel(lists, c)).join(", ") },
  ].filter(Boolean) as { label: string; value: string }[];

  const waysEntries = !isSoldOut(product) ? (((waysManifest as Record<string, WaysEntry[]>)[product.slug]) ?? []) : [];
  const hasWays = waysEntries.length > 0;
  const woven = isWovenCraft(craft);
  // Shops near Lake Villa can skip the wait: local pickup, when the shop offers it.
  const pickup = onSiteCheckout ? checkoutInfo?.pickup : null;
  // One real customer review near the price: one written about this piece if there is one, otherwise the newest.
  const about = (r: (typeof testimonials)[number]) => [product.id, product.slug.toLowerCase(), product.title.toLowerCase()].includes((r.product ?? "").trim().toLowerCase());
  const review = testimonials.find(about) ?? testimonials[0];
  // One reassurance line under the buy buttons. Free shipping only shows when the shop's own rule makes it free for this piece.
  const threshold = settings.freeShippingThreshold;
  const freeShip = threshold > 0 && threshold < 1 ? "Free US shipping" : threshold >= 1 && product.price >= threshold ? "Free US shipping" : null;
  const reassure = { freeShip, returns: `${settings.returnDays}-day returns`, ships: `Ships in ${settings.shipsWithin || "1–2 business days"}` };
  const dim = product.dimensions || descriptionText(product);
  const size = parseInches(dim);
  const sizeText = product.type === "pouch" || !size ? null : `${size.w} × ${size.l} in`;
  const { rows: descRows, notes: descNotes, paragraphs } = splitDescription(product.description);
  const glanceRows = descRows.length ? descRows : details;
  // The newest Etsy review written about this very piece, if any. Never made up: nothing shows without one.
  const pieceReview = etsyReviews.filter((r) => r.productSlug === product.slug && r.text.trim()).sort((a, b) => b.date.localeCompare(a.date))[0];
  const reviews = (
    <div className="mt-8 space-y-2 text-[0.95rem] leading-snug">
      {pieceReview && <ProductEtsyReview review={pieceReview} />}
      {review && !pieceReview && (
        <figure className="rounded-lg bg-sand px-3 py-2 text-sm">
          {review.rating && <Stars rating={review.rating} className="text-base" />}
          <blockquote className="line-clamp-3 italic">“{review.quote}”</blockquote>
          <figcaption className="mt-1 text-muted">
            — {review.name}
            {review.location && `, ${review.location}`}
            {review.verified && <span> · Verified buyer</span>}
          </figcaption>
        </figure>
      )}
      <p className="text-sm">
        <Link href={`/reviews/new?product=${encodeURIComponent(product.slug)}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t("reviewsWriteLink")}
        </Link>
      </p>
    </div>
  );
  const madeLine = t(woven ? "productStoryWoven" : "productStoryMade", { origin: product.origin || "India" });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.shortDescription,
    image: realFirst(product.images).flatMap((i) => (i.url ? [new URL(i.url, siteUrl()).toString()] : [])),
    material: materialLabel(lists, product.material),
    color: product.colors.map((c) => colorLabel(lists, c)).join(", ") || undefined,
    brand: { "@type": "Brand", name: t("siteName") },
    offers: offersFor(product),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="pb-8 md:container-page md:pt-8 md:pb-0">
        <ProductTint word={craft?.label ?? category?.label ?? kindLabel(product.type) ?? undefined} initialPhoto={(defaultVariant(product)?.image?.url ?? realFirst(product.images)[0]?.url) ?? null}>
        <nav aria-label="Breadcrumb" className="container-page hidden text-sm text-muted md:mb-6 md:block md:px-0">
          <Link href="/shop" className="hover:text-ink">
            Shop
          </Link>
          {category && (
            <>
              {" / "}
              <Link href={`/shop/${category.slug}`} className="hover:text-ink">
                {category.plural}
              </Link>
            </>
          )}
        </nav>

        <div className="md:grid md:grid-cols-[1.15fr_1fr] md:gap-12 lg:gap-16">
          {/* The wrapper leaves room under the photo for the docked rail (md+). */}
          <div className="md:[&>div]:max-w-[calc((100svh-22rem)*0.8)]">
          <ViewTransition enter={SLIDE} exit={SLIDE_OUT} default="none">
          <ProductGallery
            images={product.images.map((img) => ({ ...img, live: directVideoUrl(img.live) }))}
            title={product.title}
            videos={(product.videos?.length ? product.videos : product.videoUrl ? [{ url: product.videoUrl }] : []).map((v) => ({ ...v, url: directVideoUrl(v.url) }))}
            initialValues={defaultVariant(product)?.values}
            vtName={productVtName(product.slug)}
          />
          </ViewTransition>
          </div>

          <ViewTransition enter={FADE} exit={FADE_OUT} default="none">
          <div className="container-page pt-4 md:px-0 md:pt-0">
            <div>
              <p className="eyebrow sc-rise mb-1 md:mb-2">
                {railIndex >= 0 && `${String(railIndex + 1).padStart(2, "0")} —— `}
                {[craft?.label, category?.label].filter(Boolean).join(" · ")}
                {product.origin && <span className="hidden text-zari md:inline"> · {product.origin}</span>}
              </p>
              <h1 className={`sc-rise leading-[1.08] ${titleSize(product.title)}`} style={{ "--n": 1 } as React.CSSProperties}>
                {product.title}
              </h1>
              <div className="sc-rise" style={{ "--n": 2 } as React.CSSProperties}>
                <EtsyRatingLine rating={settings.etsyRating} count={settings.etsyReviewCount} reviews={etsyReviews} etsyUrl={site.etsyUrl} />
              </div>
              {/* Price, stock, the option picker (colours…) and the buy buttons. */}
              <ProductPurchase afterBuy={onSiteCheckout ? <PaymentMarks /> : null} sizeText={sizeText} sizeBlock={<SizeFigure waysAnchor={hasWays} dimensions={dim} type={product.type} />} reassure={reassure} product={product} onSiteCheckout={onSiteCheckout} express={express} giftOffer={onSiteCheckout && checkoutInfo?.freeGift?.productId !== product.id ? giftOffer(checkoutInfo?.freeGift, all) : null} />
              <TrackViewContent slug={product.slug} title={product.title} price={product.price} />
              {/* Phone: the rail sits right after the buy panel. Desktop has a docked one below. */}
              <div className="mt-4 md:hidden">{railNode}</div>
              {/* A sales partner signed in on this device: their link for this piece. */}
              <PartnerShareBar title={product.title} />

              <DetailsGlance title="Details at a glance" rows={glanceRows} notes={descNotes} />
              <AboutPiece title="About this piece" paragraphs={paragraphs}>
                <p className="mt-3 text-[1rem] font-medium">{madeLine}</p>
                <ArtisanCard craft={craft} origin={product.origin} craftTitle={craft ? t("productCraftPrefix", { craft: craft.label }) : undefined} />
              </AboutPiece>

              <div className="mt-8 divide-y divide-line border-y border-line">
                {product.care && (
                  <Accordion title={t("productAccCare")}>
                    <p className="leading-relaxed">{product.care}</p>
                    <Link href="/care-guide" className="mt-2 inline-block text-sm underline underline-offset-4">
                      {t("productCareLink")}
                    </Link>
                  </Accordion>
                )}
                <Accordion title={t("productAccShipping")}>
                  {pickup && <p className="mb-2 font-medium">{pickup.cents === 0 ? t("productPickupFree") : t("productPickupPaid", { price: formatPrice(pickup.cents / 100) })}</p>}
                  <p className="leading-relaxed">
                    {t("productShippingBody", { shipsWithin: settings.shipsWithin, days: settings.returnDays, finalSale: t("finalSaleNote") })}{" "}
                    <Link href="/policies/shipping" className="underline underline-offset-4">
                      Shipping
                    </Link>{" "}
                    ·{" "}
                    <Link href="/policies/returns" className="underline underline-offset-4">
                      Returns
                    </Link>
                  </p>
                </Accordion>
              </div>

              {reviews}

              <ul className="mt-6 grid grid-cols-2 gap-3 text-sm text-muted">
                <li className="flex items-center gap-2">
                  <LeafIcon size={18} /> {t("productPromiseQuality")}
                </li>
                <li className="flex items-center gap-2">
                  <ShieldIcon size={18} /> {t("productPromiseSecure")}
                </li>
              </ul>
            </div>
          </div>
          </ViewTransition>

          {/* Desktop: docked to the bottom of the screen while the piece is on screen, ends with the hero. */}
          <div className="tint-panel sticky bottom-3 z-20 col-span-2 mt-10 hidden rounded-2xl border px-5 py-0 shadow-[0_18px_40px_-24px_rgb(35_49_66/0.5)] backdrop-blur md:block md:pr-48">{railNode}</div>
        </div>
        </ProductTint>

        {hasWays && <WaysToWear product={product} entries={waysEntries} />}

        {related.length > 0 && (
          <section className="container-page mt-20 md:px-0">
            <h2 className="mb-6 text-3xl">{t("productRelatedHeading")}</h2>
            <ProductGrid products={related} />
          </section>
        )}
        <RecentlyViewed slug={product.slug} skip={related.map((p) => p.slug)} heading="Recently viewed" />
      </div>
    </>
  );
}

const SLIDE = { "nav-forward": "vt-in-right", "nav-back": "vt-in-left", default: "none" } as const;
const SLIDE_OUT = { "nav-forward": "vt-out-left", "nav-back": "vt-out-right", default: "none" } as const;
const FADE = { "nav-forward": "vt-fade-in", "nav-back": "vt-fade-in", default: "none" } as const;
const FADE_OUT = { "nav-forward": "vt-fade-out", "nav-back": "vt-fade-out", default: "none" } as const;

/** Long names wrap and step the size down; they are never cut off. */
function titleSize(title: string) {
  if (title.length > 90) return "text-[1.35rem] md:text-[1.75rem]";
  if (title.length > 70) return "text-[1.5rem] md:text-[2rem]";
  if (title.length > 50) return "text-[1.65rem] md:text-[2.4rem] xl:text-[2.6rem]";
  return "text-[1.75rem] md:text-[2.5rem] xl:text-[3rem]";
}

/** The pieces the rail glides through: the same category first, then other pieces in stock (this piece always included), at most 24. */
function railPieces(all: Product[], product: Product, cap = 24): RailPiece[] {
  const ok = (p: Product) => p.id === product.id || !isSoldOut(p);
  const same = all.filter((p) => ok(p) && p.type === product.type);
  const rest = all.filter((p) => ok(p) && p.type !== product.type);
  let list = [...same, ...rest].slice(0, cap);
  if (!list.some((p) => p.id === product.id)) list = [...list.slice(0, cap - 1), product];
  return list.map((p) => ({ slug: p.slug, title: p.title, image: leadImage(p.images) }));
}

/** Search engines see one offer, or a price range when the options have different prices. */
function offersFor(product: Product) {
  const url = `${siteUrl()}/product/${product.slug}`;
  const common = { url, priceCurrency: "USD", itemCondition: "https://schema.org/NewCondition" };
  const availability = (inStock: boolean) => (inStock ? "https://schema.org/InStock" : "https://schema.org/SoldOut");
  if (!hasOptions(product)) return { "@type": "Offer", ...common, price: product.price.toFixed(2), availability: availability(!isSoldOut(product)) };
  const { min, max } = priceRange(product);
  return {
    "@type": "AggregateOffer",
    ...common,
    lowPrice: min.toFixed(2),
    highPrice: max.toFixed(2),
    offerCount: product.variants!.length,
    availability: availability(product.variants!.some(variantAvailable)),
  };
}

function Accordion({
  title,
  defaultOpen,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details className="group py-1" open={defaultOpen}>
      <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-[0.95rem] font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-xl leading-none transition-transform group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <div className="pb-5 text-ink/85">{children}</div>
    </details>
  );
}

/** Some listings only state the size inside the description ("Size: 40 x 80 in"); pull that line out as plain text. */
function descriptionText(product: Product): string | undefined {
  const text = (product.description ?? [])
    .map((b) => (typeof b === "string" ? b : ((b as { children?: { text?: string }[] }).children ?? []).map((c) => c.text ?? "").join("")))
    .join("\n");
  return /\d+(?:\.\d+)?\s*[x×]\s*\d+(?:\.\d+)?\s*(?:in|inch|inches|")/i.exec(text)?.[0];
}

/** The description as plain paragraphs, with its "Details" block (lines "Label: value") and "Please note" lines pulled out. */
function splitDescription(desc: Product["description"]): { rows: { label: string; value: string }[]; notes: string[]; paragraphs: string[] } {
  const parts = (desc ?? [])
    .map((b) => (typeof b === "string" ? b : ((b as { children?: { text?: string }[] }).children ?? []).map((c) => c.text ?? "").join("")))
    .map((x) => x.trim())
    .filter(Boolean);
  const rows: { label: string; value: string }[] = [];
  const notes: string[] = [];
  const paragraphs: string[] = [];
  for (const part of parts) {
    const lines = part.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines[0]?.toLowerCase().replace(/:$/, "") !== "details") {
      paragraphs.push(part);
      continue;
    }
    for (const line of lines.slice(1)) {
      const m = /^([^:]{1,40}):\s*(.+)$/.exec(line);
      if (!m) notes.push(line);
      else if (/^please note$/i.test(m[1])) notes.push(`${m[1]}: ${m[2]}`);
      else rows.push({ label: m[1], value: m[2] });
    }
  }
  return { rows, notes, paragraphs };
}
