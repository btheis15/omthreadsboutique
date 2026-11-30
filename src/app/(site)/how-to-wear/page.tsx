import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How to Wear a Shawl, Wrap or Scarf",
  description: "Eight easy ways to wear a shawl, wrap or scarf, where it comes in handy, and how to care for it.",
  alternates: { canonical: "/how-to-wear" },
};

const SIZES = [
  { name: "Stole (about 28 x 80 inches).", text: "A long, narrow, scarf-style wrap. Pick this one to wear with a coat, over a dress, or as a scarf for anyone." },
  { name: "Shawl or wrap (about 40 x 80 inches).", text: "Wide enough to wrap around your shoulders and arms, or cover your lap. Pick this for a chilly restaurant, church, or an evening out." },
  { name: "Blanket wrap (about 50 x 95 inches).", text: "Big and cozy, closer to a throw. Pick this for a plane, the bleachers, or the couch." },
];

const WAYS = [
  ["Classic drape", "Fold it in half lengthwise. Lay it over both shoulders so the ends hang evenly in front. It falls softly over your arms."],
  ["Over the shoulder", "Drape it around your shoulders, then toss one end over the opposite shoulder. It stays put and looks relaxed."],
  ["Scarf loop with a coat", "Fold it in half and wrap it once around your neck. Pull the loose ends through the loop. Tuck it into your coat."],
  ["Belted", "Drape it over a sweater or dress. Cinch it at the waist with a belt so it stays in place while you move."],
  ["Cozy cape", "Open it fully and lay it across your back. Gather the ends in front and hold them, or pin them with a brooch. Easy elegance for an evening out, no coat needed."],
  ["Lap or travel blanket", "Unfold it and spread it over your lap and legs on a plane, in the car, or in the stands at a game."],
  ["Couch or bed throw", "Fold it over the arm of the couch or the foot of the bed. It is ready when you want it, and it looks nice sitting there."],
  ["Scarf for anyone", "Fold it long and narrow. Loop it once, or let both ends hang under a coat. It works just as well for men."],
];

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

export default function HowToWearPage() {
  return (
    <article className="container-page max-w-[700px] pt-10 pb-4 text-[1.0625rem] leading-relaxed md:pt-16 md:text-[1.125rem]">
      <h1 className="text-4xl md:text-6xl">How to Wear a Shawl, Wrap or Scarf</h1>
      <p className="mt-4 text-lg text-muted md:text-xl">Not sure what to do with one of these soft, generous pieces? This page shows you easy ways to wear it, where it helps, and how to care for it.</p>

      <h2 className={h2}>Shawl, wrap, stole, scarf: what&apos;s the difference?</h2>
      <p className="mt-4">The names overlap, and shops use them loosely. Here is how we think about them, by size.</p>
      {SIZES.map((s) => (
        <p key={s.name} className="mt-4">
          <strong>{s.name}</strong> {s.text}
        </p>
      ))}
      <p className="mt-4">A &quot;scarf&quot; is simply the smallest of the family. If you can wear it around your neck, you can call it a scarf.</p>

      <h2 className={h2}>How warm is it?</h2>
      <p className="mt-4">Fabric, weight and size decide how warm a piece feels. We rate each one on three levels.</p>
      <p className="mt-4"><strong>Light layer: about as warm as a light cardigan.</strong> Fine wool and pashmina-blend stoles are usually light layers. Good for cool rooms and mild days.</p>
      <p className="mt-4"><strong>Everyday warm: like your favorite sweater.</strong> Most wool shawls are everyday warm. Good for chilly days and evenings out.</p>
      <p className="mt-4"><strong>Extra warm: like a cozy winter blanket.</strong> Big blanket shawls and yak wool are extra warm. Good for cold days and cozy nights.</p>

      <h2 className={h2}>8 easy ways to wear one</h2>
      <p className="mt-4">None of these take any fuss. Put it on, check the mirror once, and go.</p>
      <ol className="mt-6 space-y-4">
        {WAYS.map(([name, text], i) => (
          <li key={name} className="flex gap-4 rounded-2xl border border-line bg-sand p-4 md:p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-semibold text-ivory" aria-hidden>
              {i + 1}
            </span>
            <p>
              <strong className="block text-lg">{name}</strong>
              {text}
            </p>
          </li>
        ))}
      </ol>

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
    </article>
  );
}
