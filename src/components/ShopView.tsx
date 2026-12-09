import Link from "next/link";
import { Suspense } from "react";
import { filterProducts, getLists, getSettings, getT, isSoldOut, type ProductFilters, type SortKey } from "@/lib/catalog";
import { parseWarmth, WARMTH, type Warmth } from "@/lib/warmth";
import { WarmthMarks } from "./WarmthMeter";
import { typesWithProducts } from "@/lib/lists";
import type { Product } from "@/lib/types";
import { ProductGrid } from "./ProductCard";
import { ShopFilters } from "./ShopFilters";
import { ProductShowcase } from "./showcase/ProductShowcase";
import { buildShowcaseItems } from "./showcase/showcase-data";
import { liveCheckout } from "@/lib/payments";

export type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const many = (v: string | string[] | undefined) => one(v)?.split(",").filter(Boolean);

export function parseFilters(sp: SearchParams): ProductFilters {
  const max = Number(one(sp.max));
  return {
    q: one(sp.q),
    colors: many(sp.color),
    materials: many(sp.material),
    crafts: many(sp.craft),
    styles: one(sp.style) ? [one(sp.style)!] : undefined,
    warmth: parseWarmth(one(sp.warmth)),
    maxPrice: Number.isFinite(max) && max > 0 ? max : undefined,
    sort: (one(sp.sort) as SortKey) || undefined,
    inStockOnly: one(sp.instock) === "1",
  };
}

export async function ShopView({
  title,
  description,
  products,
  searchParams,
  activeCategory,
  allProducts,
  quizLink,
}: {
  title: string;
  description?: string;
  products: Product[];
  searchParams: SearchParams;
  activeCategory?: string;
  /** The whole catalog, when `products` is already narrowed (category page), so other types still show. */
  allProducts?: Product[];
  /** A quiet "not sure where to start?" link under the intro (the main shop page only). */
  quizLink?: boolean;
}) {
  const [lists, tx, settings, onSiteCheckout] = await Promise.all([getLists(), getT(), getSettings(), liveCheckout()]);
  const filtered = filterProducts(products, parseFilters(searchParams), lists);
  // The browsing showcase mirrors the grid (same filtered list, in-stock first); a text search stays a plain grid.
  const showcaseItems = one(searchParams.q)?.trim()
    ? []
    : buildShowcaseItems([...filtered].sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b))), lists, 24);
  const showShowcase = showcaseItems.length >= 2;
  // Phones open on the plain grid; one-by-one is opt-in there (?view=one, or a shared ?piece= link). Desktop always shows it.
  const oneByOne = one(searchParams.view) === "one" || !!one(searchParams.piece);
  const oneByOneHref = (() => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) if (k !== "view" && typeof (Array.isArray(v) ? v[0] : v) === "string") q.set(k, one(v)!);
    q.set("view", "one");
    return `?${q.toString()}`;
  })();
  // The active type stays in the row even when it has no pieces, so its own page still reads right.
  const categories = lists.types
    .filter((t) => t.slug === activeCategory || typesWithProducts(lists, allProducts ?? products).includes(t))
    .map((t) => ({ slug: t.slug, title: t.plural }));
  const availableColors = [...new Set(products.flatMap((p) => p.colors))];
  const availableMaterials = [...new Set(products.map((p) => p.material).filter(Boolean) as string[])];
  const filterLists = { colors: lists.colors, materials: lists.materials, crafts: lists.crafts.map(({ value, label, hindi }) => ({ value, label, hindi })) };
  const availableStyles = [...new Set(products.flatMap((p) => p.styles ?? []))];
  const availableWarmth = [...new Set(products.map((p) => p.warmth).filter(Boolean) as number[])];
  const activeWarmth = parseWarmth(one(searchParams.warmth));
  const basePath = activeCategory ? `/shop/${activeCategory}` : "/shop";
  const styleLabels = Object.fromEntries(lists.styles.map((s) => [s.value, s.label]));
  const availableCrafts = [...new Set(products.map((p) => p.craft).filter(Boolean) as string[])];

  return (
    <>
    <div className={`container-page ${showShowcase ? "pt-5 md:pt-6" : "pt-8 md:pt-12"}`}>
      <header className={`max-w-2xl ${showShowcase ? "mb-3" : "mb-6"}`}>
        <p className={`animate-rise font-deva text-lg text-accent ${showShowcase ? "hidden md:hidden" : ""}`}>संग्रह</p>
        <h1 className={`animate-rise ${showShowcase ? "text-3xl md:text-4xl" : "text-4xl md:text-6xl"}`} style={{ "--i": 1 } as React.CSSProperties}>
          {title}
        </h1>
        {description && (
          <p className={`animate-rise text-muted ${showShowcase ? "mt-1 text-sm md:text-base" : "mt-3 md:text-lg"}`} style={{ "--i": 2 } as React.CSSProperties}>
            {description}
          </p>
        )}
        {quizLink && (
          <p className={`animate-rise text-sm text-muted ${showShowcase ? "mt-1" : "mt-3"}`} style={{ "--i": 3 } as React.CSSProperties}>
            Not sure where to start?{" "}
            <Link href="/find-your-shawl" className="text-ink underline underline-offset-4 hover:text-accent">
              Find your shawl
            </Link>
          </p>
        )}
      </header>

      <nav aria-label="Categories" className="no-scrollbar -mx-4 mb-1 flex gap-2 overflow-x-auto px-4">
        {[{ slug: undefined, title: "All" }, ...categories].map((c) => {
          const on = activeCategory === c.slug;
          return (
            <Link
              key={c.title}
              href={c.slug ? `/shop/${c.slug}` : "/shop"}
              aria-current={on ? "page" : undefined}
              className={`inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm transition-colors ${
                on ? "border-ink bg-ink text-ivory" : "border-line bg-white hover:border-ink"
              }`}
            >
              {c.title}
            </Link>
          );
        })}
      </nav>
    </div>

    {showShowcase && !oneByOne && (
      <div className="container-page mt-3 md:hidden">
        <Link href={oneByOneHref} scroll={false} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ink/25 px-4 text-sm transition-transform duration-300 [transition-timing-function:var(--ease-spring)] active:scale-95">
          Browse one by one →
        </Link>
      </div>
    )}

    {showShowcase && (
      <div className={oneByOne ? "" : "hidden md:block"}>
        <div className="container-page flex items-center justify-between gap-4 text-sm">
          <h2 className="eyebrow">Browse one by one</h2>
          <p className="flex gap-4">
            <a href="#all-pieces" className="inline-flex min-h-10 items-center underline underline-offset-4 hover:text-accent">
              Filter
            </a>
            <a href="#all-pieces" className="inline-flex min-h-10 items-center underline underline-offset-4 hover:text-accent">
              See all as a grid ↓
            </a>
          </p>
        </div>
        <ProductShowcase
          key={showcaseItems.map((i) => i.product.slug).join("|")}
          items={showcaseItems}
          onSiteCheckout={onSiteCheckout}
          label={`${title}: pieces to explore`}
          syncParam="piece"
          freeShippingThreshold={settings.freeShippingThreshold}
        />
      </div>
    )}

    <div className="container-page">
      {showShowcase && (
        <h2 id="all-pieces" className={`scroll-mt-24 text-3xl md:pt-10 md:text-4xl ${oneByOne ? "pt-10" : "pt-6"}`}>
          {filtered.length === products.length ? "All " : ""}
          {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
        </h2>
      )}
      <div className={`${showShowcase ? "pt-4 " : ""}lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10 xl:grid-cols-[16.5rem_1fr]`}>
        <Suspense>
          <ShopFilters
            mode="sidebar"
            availableColors={availableColors}
            availableMaterials={availableMaterials}
            availableCrafts={availableCrafts}
            availableStyles={availableStyles}
            availableWarmth={availableWarmth}
            lists={{ ...filterLists, styles: lists.styles }}
            resultCount={filtered.length}
          />
        </Suspense>
        <div className="min-w-0">
          <Suspense>
            <ShopFilters
              availableColors={availableColors}
              availableMaterials={availableMaterials}
              availableCrafts={availableCrafts}
            availableStyles={availableStyles}
            availableWarmth={availableWarmth}
            lists={{ ...filterLists, styles: lists.styles }}
              resultCount={filtered.length}
            />
          </Suspense>

          {availableWarmth.length > 0 && (
            <nav aria-label="Warmth" className="no-scrollbar -mx-4 mt-4 flex items-center gap-1 overflow-x-auto whitespace-nowrap px-4 text-sm text-muted md:mx-0 md:px-0">
              <span className="mr-1 shrink-0">Warmth:</span>
              {([1, 2, 3] as Warmth[]).map((w) => {
                const on = activeWarmth === w;
                const q = new URLSearchParams(Object.entries(searchParams).flatMap(([k, v]) => (k === "warmth" || v === undefined ? [] : [[k, one(v) ?? ""]] as [string, string][])));
                if (!on) q.set("warmth", String(w));
                const qs = q.toString();
                return (
                  <Link
                    key={w}
                    href={`${basePath}${qs ? `?${qs}` : ""}`}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 ${on ? "border-ink bg-ink text-ivory" : "border-transparent hover:border-line"}`}
                  >
                    <WarmthMarks warmth={w} size={11} className={on ? "[&_path]:stroke-zari-light" : ""} />
                    {WARMTH[w].label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="pt-3">
            {filtered.length ? (
              <ProductGrid styleLabels={styleLabels} products={filtered} preloadFirst={4} columns="sidebar" />
            ) : (
              <div className="py-20 text-center">
                <p className="font-display text-2xl">{tx("shopNoResultsTitle")}</p>
                <p className="mt-2 text-muted">{tx("shopNoResultsHint")}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}
