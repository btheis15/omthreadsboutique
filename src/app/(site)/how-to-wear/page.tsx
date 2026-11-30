import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import { getProducts, isSoldOut } from "@/lib/catalog";
import { Price } from "@/components/Price";
import { formatPrice } from "@/lib/site";
import type { Product } from "@/lib/types";
import { listingCompareAt, priceRange } from "@/lib/variants";

export const metadata: Metadata = {
  title: "How to Wear a Shawl: 8 Easy Ways, Plus How to Pick Your Size",
  description: "Eight easy ways to wear a shawl, wrap or scarf, where it comes in handy, and how to care for it.",
  alternates: { canonical: "/how-to-wear" },
};

type Entry = { file: string; name: string; text: string; slug: string; alt: string };

const WAYS: Entry[] = [
  { file: "way-1-classic-drape-kani-jaal", name: "The Classic Drape", text: "Fold the shawl in half lengthwise, lay it over both shoulders, and let the two ends hang evenly down the front.", slug: "reversible-shawl-pure-wool-and-tencel-paisley-kani-jaal", alt: "Illustration of a woman wearing a rose-pink paisley shawl in a classic drape over both shoulders" },
  { file: "way-2-over-the-shoulder-kullu", name: "Over the Shoulder", text: "Drape it around your shoulders and toss one end back over the opposite shoulder.", slug: "handwoven-kullu-wool-shawl-himalayan-earth-tones", alt: "Illustration of a man wearing a cream wool shawl with one end tossed over his shoulder" },
  { file: "way-3-scarf-loop-kullu-border", name: "The Scarf Loop", text: "Fold it narrow, loop it once around your neck, pull both ends through the loop, and tuck it into your coat.", slug: "kulu-border-khadi-shawl-authentic-himalayan-wool-blend-wrap", alt: "Illustration of a woman wearing a rust-orange shawl with a geometric border, looped as a scarf with a coat" },
  { file: "way-4-belted-kani-woven", name: "Belted", text: "Drape it over both shoulders and down the front like a vest, then hold it at the waist with a slim belt.", slug: "kani-woven-shawl-multi-floral-chinar-jaal-design", alt: "Illustration of a woman wearing a teal floral shawl belted at the waist" },
  { file: "way-5-cozy-cape-kashmiri", name: "The Cozy Cape", text: "Open it fully across your back and shoulders like a cape, and fasten the front edges at your chest with a brooch.", slug: "hand-embroidered-kashmiri-pashmina-shawl", alt: "Illustration of a woman wearing an ivory shawl with rust-brown embroidery as a cape fastened with a brooch" },
  { file: "way-6-lap-blanket-meditation", name: "Lap & Travel Blanket", text: "Spread it over your lap and legs: on a plane, in the car, or in a chilly theater.", slug: "handwoven-himalayan-meditation-shawl-or-blanket-trimurti-and-vedic-guna-inspired", alt: "Illustration of a man seated with a gray striped wool shawl spread over his lap" },
  { file: "way-7-couch-throw-daks", name: "On the Couch", text: "Fold it over the arm of the sofa, ready to pull over your legs.", slug: "classic-british-check-woolen-lohi-shawl", alt: "Illustration of a cream, tan and black checked wool shawl folded over the arm of a sofa" },
  { file: "way-8-scarf-for-anyone-mens-check", name: "A Scarf for Anyone", text: "Fold it long and narrow and wear it as a scarf inside an open coat. Works for everyone.", slug: "mens-check-pashmina-wool-shawl", alt: "Illustration of a man wearing a beige and black check shawl as a scarf inside an open coat" },
];

const SIZES: Entry[] = [
  { file: "size-1-stole-ikat", name: "Stole: about 28 x 80 inches", text: "The narrow one. Wears like a wide scarf. Pick this one to wear with a coat, over a dress, or as a scarf for anyone.", slug: "ikat-stole-50-50-pashmina-fine-wool", alt: "Illustration of a woman wearing a chocolate-brown striped stole" },
  { file: "size-2-shawl-darbar", name: "Shawl: about 40 x 80 inches", text: "The classic wrap. Covers your shoulders and upper arms. Pick this for a chilly restaurant, church, or an evening out.", slug: "chinar-leaf-pashmina-blend-stole", alt: "Illustration of a man wearing a navy shawl with an ornate royal court border" },
  { file: "size-3-blanket-shawl-checkered-lohi", name: "Blanket shawl: about 50 x 95 inches", text: "The big one. Wraps you from shoulders to below the knees. Pick this for a plane, the bleachers, or the couch.", slug: "contemporary-checkered-wool-lohi-shawl", alt: "Illustration of an older woman wrapped in a large maroon red, cream and black checkered wool shawl" },
];

function EntryCard({ e, product, num, index }: { e: Entry; product: Product | undefined; num?: number; index: number }) {
  const hasImage = fs.existsSync(path.join(process.cwd(), "public", "how-to-wear", `${e.file}.webp`));
  const href = `/product/${e.slug}`;
  const soldOut = product ? isSoldOut(product) : false;
  const range = product ? priceRange(product) : undefined;
  return (
    <li className="flex flex-col" data-reveal style={{ "--i": index % 2 } as React.CSSProperties}>
      {hasImage && (
        <figure>
          <Link href={href} className="relative block aspect-square overflow-hidden rounded-2xl bg-sand">
            <Image src={`/how-to-wear/${e.file}.webp`} alt={e.alt} fill sizes="(min-width: 768px) 420px, 100vw" loading={index < 2 ? "eager" : "lazy"} className="object-cover" />
          </Link>
          {product && <figcaption className="mt-2 text-sm text-muted">Illustration of our {product.title}</figcaption>}
        </figure>
      )}
      <h3 className="mt-4 font-sans text-xl font-semibold leading-snug md:text-2xl">
        {num ? `${num}. ` : ""}
        {e.name}
      </h3>
      <p className="mt-2">{e.text}</p>
      {product && range && (
        <div className="mt-4 rounded-2xl border border-line bg-sand p-4">
          <p className="text-base font-medium leading-snug">{product.title}</p>
          {soldOut ? (
            <p className="mt-2 text-base font-medium">Sold out</p>
          ) : (
            <>
              {range.min !== range.max ? (
                <p className="mt-1 text-lg font-medium">From {formatPrice(range.min)}</p>
              ) : (
                <Price price={range.min} compareAt={listingCompareAt(product)} className="mt-1 text-lg font-medium" />
              )}
              <Link href={href} className="mt-3 inline-flex h-14 w-full items-center justify-center rounded-full bg-accent px-8 text-lg font-medium text-ivory">
                Shop this look
              </Link>
            </>
          )}
        </div>
      )}
    </li>
  );
}

const USES = [
  "A chilly restaurant, theater, or movie house",
  "A cold office or strong air conditioning",
  "Church",
  "Over a dress at a wedding, an anniversary dinner, or a holiday party",
  "Long flights and car rides",
  "Watching the grandkids' games from the bleachers",
  "Book club, bridge, or lunch with friends",
  "Thanksgiving dinner, when the doors keep opening",
  "Reading or watching TV on the couch",
];

const WASH = ["Use cold water and a mild wool detergent.", "Press the water out gently. Don't wring or twist it.", "Lay it flat to dry, out of direct sun."];

const h2 = "mt-12 text-3xl md:text-4xl";

export default async function HowToWearPage() {
  const products = await getProducts();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const grid = "mt-6 grid gap-10 md:grid-cols-2 md:gap-x-10 md:gap-y-12";
  const note = <p className="mt-10 text-base text-muted">Illustrations are drawings of our real pieces. See each product&apos;s photos for exact colors and patterns.</p>;
  return (
    <article className="container-page pt-10 pb-4 text-[1.0625rem] leading-relaxed md:pt-16 md:text-[1.125rem]">
      <div className="mx-auto max-w-[900px]">
        <h1 className="text-4xl md:text-6xl">How to Wear a Shawl</h1>
        <p className="mt-4 max-w-[700px] text-lg text-muted md:text-xl">One piece, a dozen ways to wear it. Here are our favorite ways to wear a shawl, plus how to pick the size that suits you.</p>

        <h2 className={h2}>Ways to wear it</h2>
        <ol className={grid}>
          {WAYS.map((e, i) => (
            <EntryCard key={e.file} e={e} product={bySlug.get(e.slug)} num={i + 1} index={i} />
          ))}
        </ol>

        <h2 className={h2}>Which size do I need?</h2>
        <ul className={grid}>
          {SIZES.map((e, i) => (
            <EntryCard key={e.file} e={e} product={bySlug.get(e.slug)} index={i} />
          ))}
        </ul>
        {note}
      </div>

      <div className="mx-auto max-w-[700px]">
      <h2 className={h2}>How warm is it?</h2>
      <p className="mt-4">Fabric, weight and size decide how warm a piece feels. We rate each one on three levels.</p>
      <p className="mt-4"><strong>Light layer: about as warm as a light cardigan.</strong> Fine wool and pashmina-blend stoles are usually light layers. Good for cool rooms and mild days.</p>
      <p className="mt-4"><strong>Everyday warm: like your favorite sweater.</strong> Most wool shawls are everyday warm. Good for chilly days and evenings out.</p>
      <p className="mt-4"><strong>Extra warm: like a cozy winter blanket.</strong> Big blanket shawls and yak wool are extra warm. Good for cold days and cozy nights.</p>

      <h2 className={h2}>Where it comes in handy</h2>
      <ul className="mt-4 list-disc space-y-1.5 pl-6">
        {USES.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>

      <h2 className={h2}>Caring for it</h2>
      <p className="mt-4">Check the care line on each piece. Most of ours say dry cleaning is recommended. Some can be washed by hand.</p>
      <p className="mt-4">If you hand wash:</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-6">
        {WASH.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>
      <p className="mt-4">Store it folded in a drawer or on a shelf.</p>

      <h2 className={h2}>A thoughtful gift</h2>
      <p className="mt-4">A shawl or wrap is an easy gift. It is one size fits all, so you don&apos;t have to guess. It suits sisters, daughters, friends, moms, teachers, hosts, and coworkers. Add a note about how you would wear it, and the gift is ready to go.</p>

      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link href="/shop" className="inline-flex h-14 items-center justify-center rounded-full bg-accent px-8 text-lg font-medium text-ivory">
          Shop shawls &amp; wraps
        </Link>
        <Link href="/find-your-shawl" className="inline-flex h-14 items-center justify-center rounded-full border border-ink px-8 text-lg font-medium">
          Take the 30-second quiz
        </Link>
      </div>
      </div>
    </article>
  );
}
