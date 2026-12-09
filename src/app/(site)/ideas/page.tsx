import type { Metadata } from "next";
import Link from "next/link";
import ideasData from "@/data/ideas.json";
import { getProducts } from "@/lib/catalog";
import { IdeaCard, type Idea } from "@/components/ideas/IdeaCard";
import { IdeasBoard } from "@/components/ideas/IdeasBoard";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Ideas: ways to use, wear and pair a shawl",
  description: "Ways to use, wear and pair our handwoven shawls and stoles, from the ideas we share on Pinterest. Each one links to the piece.",
  alternates: { canonical: "/ideas" },
};

const BOARDS = [
  { slug: "one-shawl-many-uses", label: "One Shawl, Many Uses" },
  { slug: "ways-to-wear-a-shawl", label: "Ways to Wear" },
  { slug: "color-palette-pairings", label: "Color Palette Pairings" },
  { slug: "cozy-home-moments", label: "Cozy Home Moments" },
];

export default async function IdeasPage() {
  const products = new Map((await getProducts()).map((p) => [p.slug, p]));
  // Ideas flagged "review" (the text may not match the linked piece) stay hidden until checked.
  const ideas = (ideasData as (Idea & { review?: boolean })[]).filter((i) => !i.review && products.has(i.slug));
  const cards = ideas.map((idea, index) => ({
    id: idea.id,
    boards: idea.board,
    node: <IdeaCard idea={idea} product={products.get(idea.slug)!} index={index} />,
  }));
  const chips = BOARDS.filter((b) => ideas.some((i) => i.board.includes(b.slug)));
  return (
    <div className="container-page py-8 md:py-12">
      <header className="max-w-2xl">
        <p className="eyebrow">Ideas</p>
        <h1 className="mt-2 font-display text-4xl leading-tight md:text-5xl">One shawl, many ideas</h1>
        <p className="mt-3 text-lg leading-snug text-ink/80">The same ideas we share on Pinterest — ways to use, wear and pair our pieces.</p>
        <a href="https://www.pinterest.com/omthreadsboutique" target="_blank" rel="noopener" className="mt-3 inline-flex min-h-11 items-center text-base font-medium text-accent hover:underline">
          Follow on Pinterest →
        </a>
      </header>
      <IdeasBoard chips={chips} cards={cards} />
      <div className="mt-12 flex justify-center">
        <Link href="/shop" className="inline-flex min-h-12 items-center rounded-full bg-accent px-7 text-base font-medium text-ivory transition [transition-timing-function:var(--ease-spring)] hover:scale-105 active:scale-95">
          Shop all pieces →
        </Link>
      </div>
    </div>
  );
}
