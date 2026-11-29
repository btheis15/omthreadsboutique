import Link from "next/link";
import { EtsyReviewsButton } from "@/components/EtsyReviewsButton";
import { Stars } from "@/components/Stars";
import { Hero } from "@/components/Hero";
import { HotSale, hotSalePicks } from "@/components/HotSale";
import { ArrowIcon, LeafIcon, ReturnIcon, TruckIcon } from "@/components/icons";
import { Marquee } from "@/components/Marquee";
import { BorderBand, Divider, JaaliPattern, Mandala, Paisley } from "@/components/ornaments";
import { ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { directVideoUrl, getCollections, getLists, getT, getProducts, getSettings, getTestimonials, getEtsyReviews, isSoldOut } from "@/lib/catalog";
import { variantAvailable } from "@/lib/variants";
import { carriedCrafts } from "@/lib/lists";
import { liveCheckout } from "@/lib/payments";
import { site } from "@/lib/site";
import { leadImage, storyImage } from "@/lib/photos";

export const revalidate = 300;

const delay = (i: number) => ({ "--i": i }) as React.CSSProperties;

export default async function HomePage() {
  const [products, collections, settings, testimonials, etsyReviews, lists, t, onSiteCheckout] = await Promise.all([
    getProducts(),
    getCollections(),
    getSettings(),
    getTestimonials(),
    getEtsyReviews(),
    getLists(),
    getT(),
    liveCheckout(),
  ]);
  const available = products.filter((p) => !isSoldOut(p));
  const newest = [...available].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 8);
  // The Featured carousel is exactly the owner's picks (admin Settings), in order: a sold-out piece, or a sold-out color, is skipped.
  const picks = (settings.featured ?? []).flatMap((f) => {
    const product = available.find((p) => p.id === f.productId);
    if (!product) return [];
    const variant = f.variantId ? product.variants?.find((v) => v.id === f.variantId) : undefined;
    if (variant && !variantAvailable(variant)) return [];
    return [{ product, variant }];
  });
  const featured = picks.map((x) => x.product);
  const heroProduct = featured[0] ?? newest[0];
  const storyProduct = featured[1] ?? newest[1];
  const categoryTiles = lists.types
    .map((c) => ({ ...c, title: c.plural, product: available.find((p) => p.type === c.value) }))
    .filter((c) => c.product)
    .slice(0, 2);

  const hotPicks = hotSalePicks(products, settings.hotSale ?? []);

  // Only the crafts of pieces the shop has.
  const shownCrafts = carriedCrafts(lists, products);
  const craftCards = shownCrafts.slice(0, 6);

  return (
    <>
      <Hero
        title={settings.heroTitle || t("heroTitleFallback")}
        subtitle={settings.heroSubtitle || t("siteDescription")}
        image={settings.heroImage ?? leadImage(heroProduct?.images)}
        images={settings.heroImages?.length ? settings.heroImages : undefined}
        greeting={t("homeGreeting")}
        shopLabel={t("heroButtonShop")}
        craftsLabel={t("heroButtonCrafts")}
        videoUrl={directVideoUrl(settings.heroVideoUrl)}
        poster={settings.heroImage?.url}
        aside={hotPicks.length ? <HotSale picks={hotPicks} heading={settings.hotSaleHeading || "Hot sale"} onSiteCheckout={onSiteCheckout} t={t} /> : undefined}
      />

      <Marquee crafts={shownCrafts} />


      {/* Promises */}
      <section className="border-b border-line">
        <ul className="container-page grid grid-cols-3 gap-2 py-5 text-center text-xs text-muted md:flex md:justify-between md:gap-6 md:text-[0.9375rem] md:whitespace-nowrap">
          <li className="flex flex-col items-center gap-1.5 md:flex-row md:justify-center md:gap-2" data-reveal style={delay(0)}>
            <LeafIcon size={20} className="text-zari" /> {t("promiseHandpicked")}
          </li>
          {settings.freeShippingThreshold > 0 && (
            <li className="flex flex-col items-center gap-1.5 md:flex-row md:justify-center md:gap-2" data-reveal style={delay(1)}>
              <TruckIcon size={20} className="text-zari" /> {(settings.freeShippingThreshold < 1 ? t("promiseFreeShippingAll") : t("promiseFreeShipping", { amount: settings.freeShippingThreshold }))}
            </li>
          )}
          <li className="flex flex-col items-center gap-1.5 md:flex-row md:justify-center md:gap-2" data-reveal style={delay(2)}>
            <ReturnIcon size={20} className="text-zari" /> {t("promiseReturns", { days: settings.returnDays })}
          </li>
        </ul>
        <p className="container-page pb-4 text-center text-sm text-muted">
          Not sure where to start?{" "}
          <Link href="/find-your-shawl" className="text-ink underline underline-offset-4 hover:text-accent">
            Find your shawl
          </Link>
        </p>
      </section>


      {/* Featured carousel: only the owner's picks (nothing shows until some are set) */}
      {picks.length > 0 && (
        <section className="mt-10 md:mt-14">
          <div className="container-page mb-7 flex items-end justify-between">
            <div data-reveal>
              <p className="font-deva text-lg text-accent">{t("homeFeaturedEyebrow")}</p>
              <h2 className="text-3xl md:text-5xl">{t("homeFeaturedHeading")}</h2>
            </div>
            <Link href="/shop" className="text-sm underline underline-offset-4" data-reveal>
              {t("homeNewViewAll")}
            </Link>
          </div>
          {/* Up to four: one row on desktop, 2×2 on phones. More than four: a swipeable row. */}
          <ul className={picks.length <= 4 ? "container-page grid grid-cols-2 gap-x-3 gap-y-9 md:gap-x-6 xl:grid-cols-4" : "no-scrollbar container-page flex scroll-px-4 snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:scroll-px-8 md:gap-6"}>
            {picks.slice(0, 12).map(({ product, variant }, i) => (
              <li key={`${product.id}:${variant?.id ?? ""}`} className={picks.length <= 4 ? "" : "w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]"}>
                <ProductCard product={product} variant={variant} morph={!variant?.image} index={i} large />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* A paisley divider sets the favorites apart from the Shawls / Stoles picker. */}
      {picks.length > 0 && categoryTiles.length > 0 && <Divider className="mt-14 md:mt-20" />}

      {/* Category arches */}
      {categoryTiles.length > 0 && (
        <section className={`container-page ${picks.length > 0 ? "mt-10 md:mt-14" : "mt-16 md:mt-24"}`}>
          <div className="mx-auto grid max-w-[34rem] grid-cols-2 gap-6 md:gap-10">
            {categoryTiles.map((c, i) => (
              <Link key={c.slug} href={`/shop/${c.slug}`} className="group block text-center" data-reveal style={delay(i)}>
                <div className="relative mx-auto">
                  {/* gold outline arch behind the photo */}
                  <div className="arch absolute -inset-2 bg-zari/60" aria-hidden="true" />
                  <div className="arch absolute -inset-[7px] bg-ivory" aria-hidden="true" />
                  <div className="arch relative aspect-[4/5] overflow-hidden bg-sand" data-reveal="curtain">
                    <ProductImage
                      image={leadImage(c.product!.images)}
                      sizes="(min-width: 640px) 272px, 45vw"
                      className="transition duration-[1400ms] ease-soft group-hover:scale-[1.06]"
                    />
                  </div>
                </div>
                <h2 className="mt-4 text-2xl md:mt-5 md:text-3xl">{c.title}</h2>
                {c.blurb && <p className="mx-auto mt-2 hidden max-w-sm text-muted sm:block">{c.blurb}</p>}
                <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent md:mt-3 md:gap-2 md:text-sm">
                  {t("homeShopType", { type: c.title.toLowerCase() })}
                  <ArrowIcon size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {categoryTiles.length > 0 && (
        <p className="container-page mt-8 text-center text-sm text-muted" data-reveal>
          {t("homeComingSoon")}
        </p>
      )}

      {/* New arrivals: off unless the owner turns it on in Settings */}
      {settings.homeNewArrivals === true && newest.length > 0 && (
        <section className="mt-16 md:mt-24">
          <div className="container-page mb-7 flex items-end justify-between">
            <div data-reveal>
              <p className="font-deva text-lg text-accent">{t("homeNewEyebrow")}</p>
              <h2 className="text-3xl md:text-5xl">{t("homeNewHeading")}</h2>
            </div>
            <Link href="/shop?sort=newest" className="text-sm underline underline-offset-4" data-reveal>
              {t("homeNewViewAll")}
            </Link>
          </div>
          <ul className="no-scrollbar container-page flex scroll-px-4 snap-x snap-mandatory gap-3 overflow-x-auto pb-2 md:scroll-px-8 md:gap-6">
            {newest.map((p, i) => (
              <li key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]">
                <ProductCard product={p} morph index={i} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* From the looms: crafts */}
      <section className="relative isolate mt-20 overflow-hidden bg-indigo text-ivory md:mt-28">
        <BorderBand id="looms-band-top" className="text-zari" />
        <JaaliPattern id="looms-jaali" className="pointer-events-none absolute inset-0 -z-10 text-zari-light" opacity={0.1} />
        <Paisley className="animate-float pointer-events-none absolute top-16 -left-10 -z-10 w-40 text-zari/25 md:left-6 md:w-56" />
        <div className="container-page py-16 md:py-24">
          <div className="max-w-2xl" data-reveal>
            <p className="font-deva text-xl text-zari-light">{t("homeCraftsEyebrow")}</p>
            <h2 className="mt-2 text-4xl md:text-6xl">{t("homeCraftsHeading")}</h2>
            <p className="mt-4 text-ivory/80 md:text-lg">{t("homeCraftsIntro")}</p>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {craftCards.map((c, i) => (
              <li key={c.value} data-reveal style={delay(i % 3)}>
                <Link
                  href={`/crafts#${c.value}`}
                  className="group flex h-full flex-col rounded-2xl border border-ivory/15 bg-indigo-deep/40 p-6 backdrop-blur-sm transition duration-500 hover:-translate-y-1 hover:border-zari/60 hover:bg-indigo-deep/70"
                >
                  {c.hindi && <span className="font-deva text-3xl text-zari-light">{c.hindi}</span>}
                  <span className="mt-3 font-display text-2xl">{c.label}</span>
                  <span className="mt-1 text-xs font-semibold tracking-[0.16em] text-ivory/60 uppercase">{c.region}</span>
                  <span className="mt-3 text-[0.95rem] text-ivory/80">{c.summary}</span>
                  <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm text-zari-light">
                    {t("homeCraftReadStory")} <ArrowIcon size={16} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-10 text-center" data-reveal>
            <Link href="/crafts" className="btn border border-zari/70 text-ivory hover:bg-zari hover:text-indigo-deep">
              {t("homeCraftsButton")}
            </Link>
          </div>
        </div>
        <BorderBand id="looms-band-bottom" className="text-zari" />
      </section>

      {/* Brand story */}
      <section className="container-page mt-20 md:mt-28">
        <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
          <div className="relative isolate mx-auto w-full max-w-md md:order-2">
            <Mandala className="animate-spin-slow pointer-events-none absolute -inset-16 -z-10 text-zari/25" />
            <div className="arch relative aspect-[4/5] overflow-hidden bg-sand" data-reveal="curtain">
              {storyProduct && (
                <div className="parallax absolute inset-0">
                  <ProductImage
                    image={storyImage(storyProduct.images)}
                    sizes="(min-width: 768px) 40vw, 90vw"
                  />
                </div>
              )}
            </div>
          </div>
          <div data-reveal>
            <p className="font-deva text-xl text-accent">{t("homeStoryEyebrow")}</p>
            <h2 className="mt-2 text-4xl md:text-6xl">{t("homeStoryHeading")}</h2>
            <p className="mt-5 max-w-md leading-relaxed text-ink/80">{t("homeStoryBody")}</p>
            <Link href="/about" className="btn btn-outline mt-8">
              {t("homeStoryButton")}
            </Link>
          </div>
        </div>
      </section>

      {/* Real customer reviews (only shown once added in the admin) */}
      {(testimonials.length > 0 || etsyReviews.length > 0) && (
        <section className="mt-20 bg-sand py-16 md:mt-28 md:py-24">
          <div className="container-page">
            <div className="mb-10 text-center" data-reveal>
              <p className="font-deva text-lg text-accent">{t("homeReviewsEyebrow")}</p>
              <h2 className="text-3xl md:text-5xl">{t("homeReviewsHeading")}</h2>
              {settings.etsyRating && (
                <p className="mt-3 text-muted">
                  {etsyReviews.length > 0 ? (
                    <EtsyReviewsButton reviews={etsyReviews} etsyUrl={site.etsyUrl} className="underline decoration-line underline-offset-4 hover:text-ink">
                      <span className="text-marigold">★</span> {settings.etsyRating.toFixed(1)} on Etsy
                      {settings.etsyReviewCount ? ` · ${settings.etsyReviewCount} reviews` : ""}
                    </EtsyReviewsButton>
                  ) : (
                    <>
                      <span className="text-marigold">★</span> {settings.etsyRating.toFixed(1)} on Etsy
                      {settings.etsyReviewCount ? ` · ${settings.etsyReviewCount} reviews` : ""}
                    </>
                  )}
                </p>
              )}
              <p className="mt-4 flex flex-wrap items-center justify-center gap-3">
                {etsyReviews.length > 0 && (
                  <EtsyReviewsButton reviews={etsyReviews} etsyUrl={site.etsyUrl} className="btn btn-outline">
                    {t("reviewsEtsyButton")}
                  </EtsyReviewsButton>
                )}
                <Link href="/reviews/new" className="btn btn-outline">
                  {t("reviewsWriteLink")}
                </Link>
              </p>
            </div>
            {testimonials.length > 0 && <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:px-0">
              {testimonials.map((t, i) => (
                <li
                  key={t.id}
                  className="w-[85%] shrink-0 snap-center rounded-2xl border border-line bg-ivory p-7 md:w-auto"
                  data-reveal
                  style={delay(i % 3)}
                >
                  <p className="font-display text-5xl leading-none text-zari" aria-hidden="true">
                    “
                  </p>
                  {t.rating && <Stars rating={t.rating} className="mt-1 block text-lg" />}
                  <blockquote className="mt-1 leading-relaxed">{t.quote}</blockquote>
                  <p className="mt-5 text-sm font-medium">
                    {t.name}
                    {t.location && <span className="font-normal text-muted"> · {t.location}</span>}
                    {t.verified && <span className="font-normal text-muted"> · Verified buyer</span>}
                  </p>
                  {t.product && <p className="text-xs text-muted">{t.product}</p>}
                </li>
              ))}
            </ul>}
          </div>
        </section>
      )}

      {/* Collections as small arches */}
      {collections.length > 0 && (
        <section className="container-page mt-20 md:mt-28">
          <h2 className="mb-8 text-center text-3xl md:text-5xl" data-reveal>
            {t("homeOccasionHeading")}
          </h2>
          <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-6 md:gap-5 md:px-0">
            {collections.map((c, i) => (
              <li key={c.slug} className="w-[38%] shrink-0 md:w-auto" data-reveal style={delay(i)}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <div className="arch relative aspect-[3/4] overflow-hidden bg-sand">
                    <ProductImage
                      image={c.image}
                      sizes="(min-width: 768px) 20vw, 40vw"
                      className="transition duration-[1200ms] ease-soft group-hover:scale-[1.08]"
                    />
                  </div>
                  <p className="mt-3 text-center text-[0.95rem] transition-colors group-hover:text-accent">{c.title}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Etsy */}
      <section className="container-page mt-20 md:mt-28">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-white text-center" data-reveal>
          <BorderBand id="etsy-band" className="text-zari" />
          <div className="px-6 py-12 md:py-16">
            <p className="eyebrow">{t("homeEtsyEyebrow")}</p>
            <h2 className="mt-3 text-3xl md:text-5xl">{t("homeEtsyHeading")}</h2>
            {settings.etsyRating && (
              <p className="mt-3 text-lg">
                <span className="tracking-widest text-marigold">★★★★★</span> {settings.etsyRating.toFixed(1)}
                {settings.etsyReviewCount ? ` from ${settings.etsyReviewCount} reviews` : ""}
              </p>
            )}
            <p className="mx-auto mt-3 max-w-lg text-muted">{t("homeEtsyBody")}</p>
            <a href={site.etsyUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline mt-7">
              {t("homeEtsyButton")}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
