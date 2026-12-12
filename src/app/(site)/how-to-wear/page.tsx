import type { Metadata } from "next";
import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import { StyleStepper, type WearStyle } from "@/components/StyleStepper";
import { getProducts, isSoldOut } from "@/lib/catalog";
import { formatPrice } from "@/lib/site";
import type { Product } from "@/lib/types";
import { priceRange } from "@/lib/variants";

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

const STYLE_STEPS: WearStyle[] = [
  {
    id: "classic-drape",
    name: "The Classic Drape",
    steps: [
      { src: "/media/3dc6059c-bca8-4cb6-ac95-0076b8674476/1000.webp", alt: "Illustration of a woman holding a navy and rose paisley shawl open in front of her, folded in half lengthwise", title: "Fold it in half, lengthwise", text: "Hold the shawl open in front of you, folded in half along its length, with the middle gathered in both hands." },
      { src: "/media/071b65af-e59d-4cb2-a80d-22a6d939f140/1000.webp", alt: "Illustration of a woman lifting a navy and rose paisley shawl up and back over her head toward her shoulders", title: "Lift it over your shoulders", text: "Raise it up and back, and let it settle across your shoulders." },
      { src: "/media/1f38a509-b822-4aba-bb0a-7103b78e9842/1000.webp", alt: "Illustration of a woman adjusting the two front ends of a navy and rose paisley shawl so they hang evenly", title: "Even out the ends", text: "Pull the two ends down in front until they hang at the same length." },
      { src: "/how-to-wear/way-1-classic-drape-kani-jaal.webp", alt: "Illustration of a woman wearing a rose-pink paisley shawl in a classic drape over both shoulders", title: "That's it — the Classic Drape", text: "Smooth it once and you're done: shoulders covered, ends even, hands free." },
    ],
  },
  {
    id: "over-the-shoulder",
    name: "Over the Shoulder",
    steps: [
      { src: "/media/e61e2bac-9328-4c6f-86f6-e7cb2a889dc7/1000.webp", alt: "Illustration of a man wearing a cream wool shawl around his shoulders with both ends hanging evenly down the front", title: "Drape it around your shoulders", text: "Lay the shawl around your shoulders and let both ends hang down the front." },
      { src: "/media/83a07e36-490a-408e-ba8c-d8fb1b356729/1000.webp", alt: "Illustration of a man drawing one end of a cream wool shawl across his chest", title: "Take hold of one end", text: "Pick up one end and bring it across your chest." },
      { src: "/how-to-wear/way-2-over-the-shoulder-kullu.webp", alt: "Illustration of a man wearing a cream wool shawl with one end tossed over his shoulder", title: "Toss it back — done", text: "Flip that end back over the opposite shoulder. It stays put, and your hands are free." },
    ],
  },
  {
    id: "scarf-loop",
    name: "The Scarf Loop",
    steps: [
      { src: "/media/c5027ac3-b6d8-4f56-9269-65e9c6c9e626/1000.webp", alt: "Illustration of a woman holding a rust-orange shawl folded into a long narrow strip", title: "Fold it long and narrow", text: "Fold the shawl in half, then in half again, so it makes a long, narrow strip." },
      { src: "/media/99e84c26-7b70-45d9-a943-f901f94239e7/1000.webp", alt: "Illustration of a woman pulling the ends of a rust-orange shawl through the loop at her neck", title: "Pull the ends through the loop", text: "Fold the strip in half, lay the loop around your neck, and pull the two ends through it." },
      { src: "/how-to-wear/way-3-scarf-loop-kullu-border.webp", alt: "Illustration of a woman wearing a rust-orange shawl with a geometric border, looped as a scarf with a coat", title: "Tuck it in — done", text: "Pull it snug and tuck the ends into your coat. Warm, neat, nothing flapping." },
    ],
  },
  {
    id: "belted",
    name: "Belted",
    steps: [
      { src: "/media/c121fd03-aeb6-4430-a420-b13a06defd08/1000.webp", alt: "Illustration of a woman wearing a teal floral shawl open over her shoulders like a vest, with no belt", title: "Drape it like a vest", text: "Lay it over both shoulders and let it hang open down the front, like a vest." },
      { src: "/media/22c157f5-3a21-44a0-b192-03f32297f31f/1000.webp", alt: "Illustration of a woman fastening a slim belt around her waist over a teal floral shawl", title: "Fasten a slim belt", text: "Wrap a slim belt around your waist, over the shawl, and fasten it at the front." },
      { src: "/how-to-wear/way-4-belted-kani-woven.webp", alt: "Illustration of a woman wearing a teal floral shawl belted at the waist", title: "Belted — done", text: "The belt holds it closed and gives it shape. Lovely over a dress or a plain top." },
    ],
  },
  {
    id: "cozy-cape",
    name: "The Cozy Cape",
    steps: [
      { src: "/media/bf247903-58e0-42ec-be08-d54c83900e34/1000.webp", alt: "Illustration of a woman holding an ivory shawl with rust-brown embroidery open wide behind her", title: "Open it all the way up", text: "Shake the shawl out to its full width and hold it open behind you." },
      { src: "/media/d6cc6400-1785-40df-b9af-8a9ff5554fcf/1000.webp", alt: "Illustration of a woman bringing the front edges of an ivory embroidered shawl together at her chest", title: "Bring the edges together", text: "Settle it across your back and shoulders like a cape, and bring the front edges together at your chest." },
      { src: "/how-to-wear/way-5-cozy-cape-kashmiri.webp", alt: "Illustration of a woman wearing an ivory shawl with rust-brown embroidery as a cape fastened with a brooch", title: "Pin it — done", text: "Fasten the front edges with a brooch. A warm cape that stays where you put it." },
    ],
  },
  {
    id: "lap-travel-blanket",
    name: "Lap & Travel Blanket",
    steps: [
      { src: "/media/7bdba824-ccd7-4745-8e36-b607f49c9053/1000.webp", alt: "Illustration of a seated man with a gray striped wool shawl folded across his knees", title: "Fold it across your knees", text: "Fold the shawl in half and lay it across your knees." },
      { src: "/media/a20975c9-cd70-4d0c-8f98-340231ace80d/1000.webp", alt: "Illustration of a seated man spreading a gray striped wool shawl open over his lap", title: "Spread it over your legs", text: "Open it out so it covers your lap and legs, right down to your ankles." },
      { src: "/how-to-wear/way-6-lap-blanket-meditation.webp", alt: "Illustration of a man seated with a gray striped wool shawl spread over his lap", title: "Settled in", text: "On a plane, in the car, or in a chilly theater — your own blanket, ready when the air turns cold." },
    ],
  },
  {
    id: "on-the-couch",
    name: "On the Couch",
    steps: [
      { src: "/media/48ee32cd-a7f2-480f-a376-f9410f60ab14/1000.webp", alt: "Illustration of a cream, tan and black checked shawl folded into a long strip on a sofa seat", title: "Fold it in thirds", text: "Fold the shawl lengthwise into a long, neat strip." },
      { src: "/media/6bf3f0b8-86af-4dc1-9136-2fc295ecd413/1000.webp", alt: "Illustration of a cream, tan and black checked shawl draped over the arm of a sofa", title: "Drape it over the arm", text: "Lay the folded shawl over the arm of the sofa, half on the seat, half hanging down." },
      { src: "/how-to-wear/way-7-couch-throw-daks.webp", alt: "Illustration of a cream, tan and black checked wool shawl folded over the arm of a sofa", title: "Ready when you are", text: "It lives there — pull it over your legs when you sit down to read or watch TV." },
    ],
  },
  {
    id: "scarf-for-anyone",
    name: "A Scarf for Anyone",
    steps: [
      { src: "/media/8630f1a5-655c-4d80-8b5f-45daa833a4c5/1000.webp", alt: "Illustration of a man holding a beige and black check shawl folded into a long narrow strip", title: "Fold it long and narrow", text: "Fold the shawl lengthwise into a narrow strip, just like a scarf." },
      { src: "/media/66e519f8-f37b-4d7b-887f-1e9ccb51f044/1000.webp", alt: "Illustration of a man wrapping a beige and black check shawl around his neck inside an open coat", title: "Wrap it around your neck", text: "Inside an open coat, wrap it once around your neck and let the ends hang down the front." },
      { src: "/how-to-wear/way-8-scarf-for-anyone-mens-check.webp", alt: "Illustration of a man wearing a beige and black check shawl as a scarf inside an open coat", title: "A scarf for anyone", text: "Button the coat over it or leave it open — the warmth of a scarf, with more coverage." },
    ],
  },
];

const SIZES: Entry[] = [
  { file: "size-1-stole-ikat", name: "Stole: about 28 x 80 inches", text: "The narrow one. Wears like a wide scarf. Pick this one to wear with a coat, over a dress, or as a scarf for anyone.", slug: "ikat-stole-50-50-pashmina-fine-wool", alt: "Illustration of a woman wearing a chocolate-brown striped stole" },
  { file: "size-2-shawl-darbar", name: "Shawl: about 40 x 80 inches", text: "The classic wrap. Covers your shoulders and upper arms. Pick this for a chilly restaurant, church, or an evening out.", slug: "chinar-leaf-pashmina-blend-stole", alt: "Illustration of a man wearing a navy shawl with an ornate royal court border" },
  { file: "size-3-blanket-shawl-checkered-lohi", name: "Blanket shawl: about 50 x 95 inches", text: "The big one. Wraps you from shoulders to below the knees. Pick this for a plane, the bleachers, or the couch.", slug: "contemporary-checkered-wool-lohi-shawl", alt: "Illustration of an older woman wrapped in a large maroon red, cream and black checkered wool shawl" },
];

function EntryCard({ e, product, num, index, stacked }: { e: Entry; product: Product | undefined; num?: number; index: number; stacked?: boolean }) {
  const hasImage = fs.existsSync(path.join(process.cwd(), "public", "how-to-wear", `${e.file}.webp`));
  const href = `/product/${e.slug}`;
  const soldOut = product ? isSoldOut(product) : false;
  const range = product ? priceRange(product) : undefined;
  const price = range ? (soldOut ? "Sold out" : `${range.min !== range.max ? "From " : ""}${formatPrice(range.min)}`) : "";
  return (
    <li className={`flex gap-4 md:flex-col md:gap-0 ${stacked ? "flex-col" : ""}`} data-reveal style={{ "--i": index % 3 } as React.CSSProperties}>
      {hasImage && (
        <Link href={href} className={`relative block aspect-square shrink-0 overflow-hidden rounded-2xl bg-sand ${stacked ? "w-full" : "w-28 self-start sm:w-36 md:w-full"}`}>
          <Image src={`/how-to-wear/${e.file}.webp`} alt={e.alt} fill sizes="(min-width: 768px) 280px, 144px" loading={index < 3 ? "eager" : "lazy"} className="object-cover" />
          <span className="absolute bottom-1 left-1 rounded bg-ivory/85 px-1.5 py-0.5 text-[0.65rem] leading-none text-muted">Illustration</span>
        </Link>
      )}
      <div className="min-w-0 flex-1 md:mt-3">
        <h3 className="font-sans text-lg font-semibold leading-snug md:text-xl">
          {num ? `${num}. ` : ""}
          {e.name}
        </h3>
        <p className="mt-1 text-base leading-snug">{e.text}</p>
        {product && range && (
          soldOut ? (
            <p className="mt-2 text-base font-medium text-muted">Sold out</p>
          ) : (
            <Link href={href} className="mt-3 inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-base font-medium text-ivory">
              {`Shop this one · ${price}`}
            </Link>
          )
        )}
      </div>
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

const h2 = "mt-10 scroll-mt-20 text-2xl md:text-4xl";
const chip = "inline-flex min-h-11 items-center rounded-full border border-line bg-white px-3.5 text-base hover:border-ink";

export default async function HowToWearPage() {
  const products = await getProducts();
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const grid = "mt-5 grid gap-6 md:grid-cols-4 md:gap-x-5 md:gap-y-8";
  const note = <p className="mt-6 text-sm text-muted">Illustrations are drawings of our real pieces. See each product&apos;s photos for exact colors and patterns.</p>;
  return (
    <article className="container-page scroll-smooth pt-10 pb-4 text-[1.0625rem] leading-snug md:pt-16 md:text-[1.125rem] md:leading-relaxed">
      <div className="mx-auto max-w-[900px]">
        <h1 className="text-4xl md:text-6xl">How to Wear a Shawl</h1>
        <p className="mt-4 max-w-[700px] text-lg text-muted md:text-xl">One piece, many ways to wear it, and how to pick your size.</p>

        <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-1.5">
          {[["ways", "Ways to wear"], ["sizes", "Sizes"], ["warmth", "Warmth"], ["care", "Care"], ["gifts", "Gifts"]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className={chip}>{label}</a>
          ))}
        </nav>

        <h2 id="ways" className={h2}>Ways to wear it</h2>
        <h3 className="mt-6 font-sans text-xl font-semibold md:text-2xl">Every style, step by step</h3>
        <p className="mt-2 max-w-[700px]">Pick a style from the list, then use the arrows to walk through it, one step at a time. Each walk-through ends with the finished look — the same picture as its card below.</p>
        <StyleStepper styles={STYLE_STEPS} />
        <ol className={grid}>
          {WAYS.map((e, i) => (
            <EntryCard key={e.file} e={e} product={bySlug.get(e.slug)} num={i + 1} index={i} />
          ))}
        </ol>

        <h2 id="sizes" className={h2}>Which size do I need?</h2>
        <ul className="mt-5 grid gap-6 md:grid-cols-3 md:gap-x-5">
          {SIZES.map((e, i) => (
            <EntryCard key={e.file} e={e} product={bySlug.get(e.slug)} index={i} />
          ))}
        </ul>
        {note}
      </div>

      <div className="mx-auto max-w-[700px]">
      <h2 id="warmth" className={h2}>How warm is it?</h2>
      <p className="mt-2">Fabric, weight and size decide how warm a piece feels. We rate each one on three levels.</p>
      <p className="mt-2"><strong>Light layer: about as warm as a light cardigan.</strong> Fine wool and pashmina-blend stoles are usually light layers. Good for cool rooms and mild days.</p>
      <p className="mt-2"><strong>Everyday warm: like your favorite sweater.</strong> Most wool shawls are everyday warm. Good for chilly days and evenings out.</p>
      <p className="mt-2"><strong>Extra warm: like a cozy winter blanket.</strong> Big blanket shawls and yak wool are extra warm. Good for cold days and cozy nights.</p>

      <h2 className={h2}>Where it comes in handy</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {USES.map((u) => (
          <li key={u} className="rounded-full bg-sand px-3 py-1 text-base leading-snug">{u}</li>
        ))}
      </ul>

      <h2 id="care" className={h2}>Caring for it</h2>
      <p className="mt-2">Check the care line on each piece. Most of ours say dry cleaning is recommended. Some can be washed by hand.</p>
      <p className="mt-2">If you hand wash:</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-6">
        {WASH.map((u) => (
          <li key={u}>{u}</li>
        ))}
      </ul>
      <p className="mt-2">Store it folded in a drawer or on a shelf.</p>

      <h2 id="gifts" className={h2}>A thoughtful gift</h2>
      <p className="mt-2">A shawl or wrap is an easy gift. It is one size fits all, so you don&apos;t have to guess. It suits sisters, daughters, friends, moms, teachers, hosts, and coworkers. Add a note about how you would wear it, and the gift is ready to go.</p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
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
