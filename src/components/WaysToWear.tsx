import Image from "next/image";
import Link from "next/link";
import { WaysRow } from "@/components/WaysRow";
import type { ProductVariant } from "@/lib/types";

export type WaysEntry = { file: string; color: string; pose: string };

const POSES: Record<string, string> = {
  "classic-drape": "Classic drape",
  "over-the-shoulder": "Over the shoulder",
  "scarf-loop": "Scarf loop",
  belted: "Belted",
  "cozy-cape": "Cozy cape",
  "lap-blanket": "Lap blanket",
  "couch-throw": "Couch throw",
  "scarf-for-anyone": "Scarf, for anyone",
  "wrapped-up": "Wrapped up",
};
const ORDER = Object.keys(POSES);

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const titleCase = (slug: string) => slug.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

/** "Ways to wear it": drawings of this piece, driven only by the manifest entries. Nothing shows without entries. */
export function WaysToWear({ product, entries }: { product: { slug: string; title: string; variants?: ProductVariant[] }; entries: WaysEntry[] }) {
  const known = entries.filter((e) => POSES[e.pose]);
  if (known.length === 0) return null;
  const names = new Map<string, string>();
  for (const v of product.variants ?? []) for (const value of v.values) names.set(slugify(value), value);
  const sorted = [...known].sort((a, b) => ORDER.indexOf(a.pose) - ORDER.indexOf(b.pose));

  return (
    <section id="ways-to-wear" className="container-page mt-20 scroll-mt-24 md:px-0">
      <div className="mb-5 flex items-baseline justify-between gap-4">
        <h2 className="text-3xl">Ways to wear it</h2>
        <Link href="/how-to-wear" className="shrink-0 text-base font-medium underline underline-offset-4 hover:text-accent">
          Full guide →
        </Link>
      </div>
      <WaysRow>
        {sorted.map((e) => {
          const pose = POSES[e.pose];
          const color = e.color === "one-design" ? null : (names.get(e.color) ?? titleCase(e.color));
          return (
            <li key={e.file} className="w-[42%] shrink-0 snap-start md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-4.5rem)/4)]">
              <div className="relative aspect-square overflow-hidden rounded-lg bg-sand">
                <Image
                  src={`/ways-to-wear/${product.slug}/${e.file}.webp`}
                  alt={`Illustration of our ${product.title}: ${pose}${color ? `, shown in ${color}` : ""}`}
                  fill
                  loading="lazy"
                  sizes="(min-width: 1024px) 24vw, (min-width: 768px) 30vw, 48vw"
                  className="object-cover"
                />
              </div>
              <p className="mt-2 text-base font-medium leading-snug text-ink">{pose}</p>
              {color && <p className="text-sm leading-snug text-muted">{color}</p>}
            </li>
          );
        })}
      </WaysRow>
      <p className="mt-3 text-sm text-muted">Drawings of this piece. See photos for exact colors.</p>
    </section>
  );
}
