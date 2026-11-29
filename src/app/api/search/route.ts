import { NextResponse } from "next/server";
import { filterProducts, getLists, getProducts } from "@/lib/catalog";
import { realFirst } from "@/lib/photos";
import { listingCompareAt, priceRange } from "@/lib/variants";

/**
 * Search-as-you-type for the header. Uses the same filterProducts() as
 * /shop?q=, so suggestions and the results page always agree. Returns only
 * the few fields a suggestion row shows. getProducts() is already cached by
 * the catalog layer, and the response is cached briefly on top of that.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });

  const [products, lists] = await Promise.all([getProducts(), getLists()]);
  const results = filterProducts(products, { q, inStockOnly: true }, lists)
    .slice(0, 6)
    .map((p) => {
      const range = priceRange(p);
      const [image] = realFirst(p.images);
      return {
        slug: p.slug,
        title: p.title,
        image: image ? { url: image.url, alt: image.alt, swatch: image.swatch } : undefined,
        price: range.min,
        // A "From" price has no single regular price to strike through.
        compareAt: range.min === range.max ? listingCompareAt(p) : undefined,
        from: range.min !== range.max,
      };
    });
  return NextResponse.json(
    { results },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
