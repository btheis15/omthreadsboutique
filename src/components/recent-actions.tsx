"use server";

import { ProductCard } from "@/components/ProductCard";
import { getProduct, isSoldOut } from "@/lib/catalog";

/**
 * The "Recently viewed" cards for the slugs a shopper's browser remembers. Runs on the server so the cards are the
 * real ProductCard; read from the cached catalog. Pieces that are gone, unlisted or sold out are left out, as is
 * anything the page already shows (`skip`). Returns nothing when no card is left.
 */
export async function recentCards(slugs: string[], skip: string[]) {
  const wanted = [...new Set(slugs.filter((s) => typeof s === "string"))].filter((s) => !skip.includes(s)).slice(0, 12);
  const products = (await Promise.all(wanted.map((s) => getProduct(s)))).filter((p): p is NonNullable<typeof p> => !!p && !isSoldOut(p));
  return products.slice(0, 6).map((p) => (
    <li key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23%]">
      <ProductCard product={p} />
    </li>
  ));
}
