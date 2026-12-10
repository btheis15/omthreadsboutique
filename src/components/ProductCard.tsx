import { ViewTransition } from "react";
import { isSoldOut } from "@/lib/catalog";
import { kindLabel } from "@/lib/kind-label";
import { formatPrice } from "@/lib/site";
import type { Product, ProductVariant } from "@/lib/types";
import { listingCompareAt, lowStockLeft, priceRange, variantAvailable, variantCompareAt, variantLabel, variantPrice } from "@/lib/variants";
import { WarmthMarks } from "./WarmthMeter";
import { fallbackLists } from "@/lib/lists";
import { WARMTH } from "@/lib/warmth";
import { CardTint } from "./motion/CardTint";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { realFirst } from "@/lib/photos";
import { CARD_ROWS } from "./card-rows";

export function Badge({ product }: { product: Product }) {
  const label = isSoldOut(product)
    ? "Sold out"
    : (listingCompareAt(product) ?? 0) > priceRange(product).min
      ? "Sale"
      : lowStockLeft(product.stock) !== null
        ? `Only ${product.stock} left`
        : product.isNew
          ? "New"
          : null;
  if (!label) return null;
  const tone =
    label === "Sale" ? "bg-accent text-ivory" : label === "Sold out" ? "bg-ink text-ivory" : "bg-ivory/95 text-ink";
  return (
    <span className={`absolute top-2 left-2 z-10 rounded-full px-2.5 py-1 text-[0.7rem] font-medium tracking-wide ${tone}`}>
      {label}
    </span>
  );
}

/** Shared-element name so the card image morphs into the product page gallery. */
export const productVtName = (slug: string) => `product-${slug}`;

export async function ProductCard({
  product,
  preload,
  morph = false,
  index = 0,
  variant,
  large = false,
  styleLabels,
}: {
  /** value -> label from lists.styles (falls back to the value). */
  styleLabels?: Record<string, string>;
  product: Product;
  /** A pick of one color (home Featured): that color's photo and price, and a link that opens the page on it. */
  variant?: ProductVariant;
  preload?: boolean;
  /** Only enable where each product appears once on the page. */
  morph?: boolean;
  index?: number;
  /** Home "Customer Favorites": 16px text and the colors in stock listed under the price (many shoppers are 55+). */
  large?: boolean;
}) {
  const [productFirst, productSecond] = realFirst(product.images);
  const first = variant?.image ?? productFirst;
  const second = variant?.image ? undefined : productSecond;
  // The badge and stock line describe the picked color, not the whole piece.
  const shown: Product = variant ? { ...product, variants: [variant], stock: variant.stock ?? product.stock } : product;
  const href = variant ? `/product/${product.slug}?${new URLSearchParams({ color: variantLabel(variant) }).toString().replace(/\+/g, "%20")}` : `/product/${product.slug}`;
  const firstStyle = product.styles?.[0];
  const styleText = firstStyle ? (styleLabels?.[firstStyle] ?? fallbackLists.styles.find((s) => s.value === firstStyle)?.label ?? firstStyle) : undefined;
  const kind = styleText ?? (product.warmth ? null : kindLabel(product.type));
  const warm = product.warmth ? WARMTH[product.warmth] : null;
  // Only the colors that can be bought today; a color that sells out drops off on its own.
  const colorsInStock = large && !variant ? (product.variants ?? []).filter(variantAvailable).map(variantLabel) : [];
  const text = large ? "text-base" : "text-[0.95rem]";
  const image = (
    <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-sand shadow-[0_1px_0_rgba(35,49,66,0.04)] transition-shadow duration-500 group-hover:shadow-[0_18px_40px_-18px_rgba(35,49,66,0.45)]">
      <Badge product={shown} />
      <ProductImage
        image={first}
        preload={preload}
        sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
        className={`transition duration-[1200ms] ease-soft group-hover:scale-[1.06] ${isSoldOut(product) ? "opacity-70" : ""}`}
      />
      {second && (
        <ProductImage
          image={second}
          sizes="(min-width: 1024px) 25vw, 33vw"
          className="hidden opacity-0 transition-opacity duration-700 group-hover:opacity-100 md:block"
        />
      )}
    </div>
  );
  return (
    <CardTint href={href} src={first?.url} index={index}>
      {morph ? (
        <ViewTransition name={productVtName(product.slug)} share="morph" default="none">
          {image}
        </ViewTransition>
      ) : (
        image
      )}
      {/* `contents`: each line below is its own row of the card grid (see CARD_ROWS); an empty row is an empty span. */}
      <div className="contents">
        {kind ? <p className="truncate px-0.5 pt-3 text-[0.8rem] font-medium text-zari">{kind}</p> : <span className="pt-3" />}
        {warm && product.warmth ? (
          <p className="flex items-center gap-1.5 px-0.5 pt-0.5 text-[0.8rem] leading-snug text-ink/80">
            <span className="sr-only">{`Warmth ${product.warmth} of 3: ${warm.label}`}</span>
            <WarmthMarks warmth={product.warmth} size={10} />
            <span aria-hidden="true" className="truncate">{warm.label}</span>
          </p>
        ) : (
          <span />
        )}
        <h3 className={`px-0.5 pt-0.5 font-sans ${text} leading-snug transition-colors group-hover:text-accent`}>{product.title}</h3>
        <div className="px-0.5 pt-0.5">
          {priceRange(shown).min !== priceRange(shown).max ? (
            <p className={`${text} font-medium`}>From {formatPrice(priceRange(shown).min)}</p>
          ) : (
            <Price price={variant ? variantPrice(product, variant) : priceRange(product).min} compareAt={variant ? variantCompareAt(product, variant) : listingCompareAt(product)} className={`${text} font-medium`} />
          )}
        </div>
        {/* A sale badge takes the corner, so the real stock is said here instead. */}
        {(variant ? (variantCompareAt(product, variant) ?? 0) > variantPrice(product, variant) : (listingCompareAt(product) ?? 0) > priceRange(product).min) && !isSoldOut(product) && lowStockLeft(shown.stock) !== null ? (
          <p className={`px-0.5 pt-0.5 ${large ? "text-base" : "text-[0.75rem]"} font-medium text-accent`}>Only {shown.stock} left</p>
        ) : (
          <span />
        )}
        {variant && large ? (
          <p className="px-0.5 pt-0.5 text-base text-ink/80">{variantLabel(variant)}</p>
        ) : colorsInStock.length > 0 ? (
          <p className="px-0.5 pt-0.5 text-base leading-snug text-ink/80">
            <span className="sr-only">Colors in stock: </span>
            {colorsInStock.join(" · ")}
          </p>
        ) : (
          <span />
        )}
      </div>
    </CardTint>
  );
}

export function ProductGrid({
  styleLabels,
  products,
  preloadFirst = 0,
  morph = true,
  columns = "full",
}: {
  products: Product[];
  preloadFirst?: number;
  morph?: boolean;
  /** "sidebar" leaves room for the desktop filter column. */
  columns?: "full" | "sidebar";
  styleLabels?: Record<string, string>;
}) {
  const cols = columns === "sidebar" ? "md:grid-cols-3 xl:grid-cols-3" : "md:grid-cols-3 lg:grid-cols-4";
  return (
    <ul className={`grid grid-cols-2 gap-x-2.5 md:gap-x-5 ${cols}`}>
      {products.map((p, i) => (
        <li key={p.id} className={`${CARD_ROWS} pb-5 md:pb-7`}>
          <ProductCard product={p} preload={i < preloadFirst} morph={morph} index={i} styleLabels={styleLabels} />
        </li>
      ))}
    </ul>
  );
}
