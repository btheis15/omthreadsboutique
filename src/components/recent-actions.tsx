"use server";

import { CARD_ROWS } from "@/components/card-rows";
import { ProductCard } from "@/components/ProductCard";
import { getProduct, isSoldOut } from "@/lib/catalog";

/**
 * The "Recently viewed" cards for the slugs a shopper's browser remembers. Runs on the server so the cards are the
 * real ProductCard; read from the cached catalog. Pieces that are gone, unlisted or sold out are left out, as is
 * anything the page already shows (`skip`). Returns nothing when no card is left.
 */
export async function recentCards(slugs: string[], skip: string[]) {
  // A server action is a public endpoint: accept only short lists of short strings.
  const clean = (v: unknown) => (Array.isArray(v) ? v.slice(0, 24).filter((s): s is string => typeof s === "string" && s.length <= 200) : []);
  const skipSet = new Set(clean(skip));
  const wanted = [...new Set(clean(slugs))].filter((s) => !skipSet.has(s)).slice(0, 12);
  const products = (await Promise.all(wanted.map((s) => getProduct(s)))).filter((p): p is NonNullable<typeof p> => !!p && !isSoldOut(p));
  return products.slice(0, 6).map((p) => (
    <li key={p.id} className={`${CARD_ROWS} snap-start`}>
      <ProductCard product={p} />
    </li>
  ));
}
