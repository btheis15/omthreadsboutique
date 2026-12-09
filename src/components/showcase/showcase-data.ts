import type { Lists, Product } from "@/lib/types";
import { craftByValue, materialLabel, typeByValue } from "@/lib/lists";
import { WARMTH } from "@/lib/warmth";
import { kindLabel } from "@/lib/kind-label";

/** What the client showcase needs for one piece. Plain data: safe to pass from a server component. */
export type ShowcaseItem = {
  product: Product;
  /** Option picked first (an owner's pick may name a color). */
  variantId?: string;
  /** Eyebrow words, e.g. ["Kani", "Stole"]. */
  eyebrow: string[];
  /** Up to three short pill labels (style, material, warmth). */
  tags: string[];
  /** The big faint word behind the photo. */
  word: string;
};

export type ShowcasePick = { product: Product; variant?: { id: string } };

/**
 * Turns products (or picks with a chosen option) into showcase items.
 * Call from any server page: `buildShowcaseItems(products, lists)`.
 */
export function buildShowcaseItems(entries: (Product | ShowcasePick)[], lists: Lists, cap = 24): ShowcaseItem[] {
  return entries.slice(0, cap).map((e) => {
    const { product, variantId } = "product" in e ? { product: e.product, variantId: e.variant?.id } : { product: e, variantId: undefined };
    const craft = craftByValue(lists, product.craft);
    const category = typeByValue(lists, product.type);
    const styles = (product.styles ?? []).map((s) => lists.styles.find((x) => x.value === s)?.label).filter(Boolean) as string[];
    const material = materialLabel(lists, product.material);
    const tags = [...styles, material, product.warmth ? WARMTH[product.warmth].label : undefined].filter(Boolean).slice(0, 3) as string[];
    const eyebrow = [craft?.label, category?.label ?? kindLabel(product.type)].filter(Boolean) as string[];
    return { product, variantId, eyebrow, tags, word: craft?.label ?? category?.label ?? kindLabel(product.type) ?? "Om Threads" };
  });
}
