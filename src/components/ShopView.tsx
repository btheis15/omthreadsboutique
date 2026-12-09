import Link from "next/link";
import { Suspense } from "react";
import { filterProducts, getLists, getT, type ProductFilters, type SortKey } from "@/lib/catalog";
import { parseWarmth, WARMTH, type Warmth } from "@/lib/warmth";
import { WarmthMarks } from "./WarmthMeter";
import { typesWithProducts } from "@/lib/lists";
import type { Product } from "@/lib/types";
import { ProductGrid } from "./ProductCard";
import { ShopFilters } from "./ShopFilters";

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
  const [lists, tx] = await Promise.all([getLists(), getT()]);
  const filtered = filterProducts(products, parseFilters(searchParams), lists);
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
    <div className="container-page pt-8 md:pt-12">
      <header className="mb-6 max-w-2xl">
        <p className="animate-rise font-deva text-lg text-accent">संग्रह</p>
        <h1 className="animate-rise text-4xl md:text-6xl" style={{ "--i": 1 } as React.CSSProperties}>
          {title}
        </h1>
        {description && (
          <p className="animate-rise mt-3 text-muted md:text-lg" style={{ "--i": 2 } as React.CSSProperties}>
            {description}
          </p>
        )}
        {quizLink && (
          <p className="animate-rise mt-3 text-sm text-muted" style={{ "--i": 3 } as React.CSSProperties}>
            Not sure where to start?{" "}
            <Link href="/find-your-shawl" className="text-ink underline underline-offset-4 hover:text-accent">
              Find your shawl
            </Link>
          </p>
        )}
      </header>

      <nav aria-label="Categories" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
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

      <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-10 xl:grid-cols-[16.5rem_1fr]">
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
  );
}
