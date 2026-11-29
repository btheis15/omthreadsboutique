import type { ProductImage, ProductVariant } from "./types";

/** True for AI-made and AI-edited pictures, which are labeled in the gallery. */
export function isAiImage(img: Pick<ProductImage, "source"> | undefined): boolean {
  return img?.source === "ai" || img?.source === "ai_edited";
}

/** A photo that counts as real for ordering: marked "real" or not marked at all. */
export function isRealImage(img: Pick<ProductImage, "source"> | undefined): boolean {
  return !!img && !isAiImage(img);
}

/**
 * Orders a product's pictures, real photos first, keeping the given order inside each group:
 * real of the picked color, real with no color, AI-edited (picked color, then no color),
 * AI-made (picked color, then no color). Pictures of other colors go last in their kind.
 */
export function orderImages<T extends ProductImage>(images: readonly T[], picked: readonly string[] = []): T[] {
  const rank = (img: T) => {
    const kind = img.source === "ai" ? 2 : img.source === "ai_edited" ? 1 : 0;
    const color = !img.color ? 1 : picked.includes(img.color) ? 0 : 2;
    return kind * 3 + color;
  };
  // Array.prototype.sort is stable, so the given order is kept within a rank.
  return images.map((img, i) => ({ img, i })).sort((a, b) => rank(a.img) - rank(b.img) || a.i - b.i).map((x) => x.img);
}

/** Real photos first (then AI-edited, then AI-made), nothing else reordered: for shop cards, lists and thumbnails. */
export function realFirst<T extends ProductImage>(images: readonly T[]): T[] {
  const kind = (img: T) => (img.source === "ai" ? 2 : img.source === "ai_edited" ? 1 : 0);
  return images.map((img, i) => ({ img, i })).sort((a, b) => kind(a.img) - kind(b.img) || a.i - b.i).map((x) => x.img);
}

/** The picture to lead with: the first real photo when there is one, else the first picture. */
export function leadImage<T extends ProductImage>(images: readonly T[] | undefined): T | undefined {
  if (!images?.length) return undefined;
  return images.find(isRealImage) ?? images[0];
}

/**
 * The thumbnail for a piece (and option): the option's own picture when it is a real photo,
 * else a real photo of that option's color, else the lead picture.
 */
export function thumbImage(images: readonly ProductImage[] | undefined, variant?: Pick<ProductVariant, "image" | "values">): ProductImage | undefined {
  const own = variant?.image;
  if (own && isRealImage(own)) return own;
  const real = orderImages(images ?? [], variant?.values ?? []).find((img) => isRealImage(img) && (!img.color || !variant || variant.values.includes(img.color)));
  return real ?? own ?? leadImage(images);
}

/** True when a product has at least one real photo and at least one AI picture (the gallery then says how it is labeled). */
export function hasRealAndAi(images: readonly ProductImage[]): boolean {
  return images.some((i) => i.source === "real") && images.some((i) => isAiImage(i));
}

/** A decorative second picture (e.g. the home story panel): the second real photo, else the first real one, else the first picture. */
export function storyImage<T extends ProductImage>(images: readonly T[]): T | undefined {
  const real = images.filter(isRealImage);
  return real[1] ?? real[0] ?? images[0];
}
