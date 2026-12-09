"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export type BoardCard = { id: string; boards: string[]; node: ReactNode };
export type BoardChip = { slug: string; label: string };

const LEAVE_MS = 190;

function Board({ chips, cards, param }: { chips: BoardChip[]; cards: BoardCard[]; param: string | null }) {
  const pathname = usePathname();
  const valid = (b: string | null) => (b && chips.some((c) => c.slug === b) ? b : "all");
  const target = valid(param);
  const [shown, setShown] = useState(target);
  const [entering, setEntering] = useState<Map<string, number>>(new Map());
  const timer = useRef<number | undefined>(undefined);
  const matches = useCallback((c: BoardCard, b: string) => b === "all" || c.boards.includes(b), []);

  // Follows the URL (chip clicks and back/forward). While target differs from what is shown, the cards that
  // are leaving fade out (derived below); after a beat the grid switches and arrivals pop in with a short stagger.
  useEffect(() => {
    if (target === shown) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const anyLeaving = cards.some((c) => matches(c, shown) && !matches(c, target));
    timer.current = window.setTimeout(
      () => {
        const next = new Map<string, number>();
        if (!reduce) cards.filter((c) => matches(c, target) && !matches(c, shown)).forEach((c, n) => next.set(c.id, n));
        setEntering(next);
        setShown(target);
      },
      reduce || !anyLeaving ? 0 : LEAVE_MS,
    );
    return () => window.clearTimeout(timer.current);
  }, [target, shown, cards, matches]);

  const pick = (slug: string) => {
    const url = new URL(window.location.href);
    if (slug === "all") url.searchParams.delete("board");
    else url.searchParams.set("board", slug);
    window.history.pushState(null, "", url.pathname + url.search + url.hash);
  };

  return (
    <>
      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0" role="group" aria-label="Boards">
        {[{ slug: "all", label: "All" }, ...chips].map((c) => {
          const on = c.slug === target;
          return (
            <button
              key={c.slug}
              type="button"
              aria-pressed={on}
              onClick={() => pick(c.slug)}
              data-board-chip={c.slug}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-base font-medium whitespace-nowrap [transition:background-color_250ms_var(--ease-soft),color_250ms_var(--ease-soft),scale_300ms_var(--ease-spring)] active:scale-95 motion-reduce:transition-none ${on ? "border-ink bg-ink text-ivory" : "border-line bg-ivory text-ink hover:border-ink/40"}`}
            >
              {c.label}
            </button>
          );
        })}
      </div>
      <ul className="mt-6 columns-1 gap-x-2.5 min-[380px]:columns-2 md:columns-3 md:gap-x-5 xl:columns-4" data-pathname={pathname}>
        {cards.map((c) => {
          const visible = matches(c, shown);
          const leaving = target !== shown && visible && !matches(c, target);
          const state = leaving ? "leaving" : !visible ? "hidden" : entering.has(c.id) && target === shown ? "entering" : "shown";
          return (
            <li key={c.id} id={`idea-${c.id}`} className="idea-item" data-state={state} style={{ "--n": entering.get(c.id) ?? 0 } as CSSProperties}>
              {c.node}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function WithParams(props: { chips: BoardChip[]; cards: BoardCard[] }) {
  return <Board {...props} param={useSearchParams().get("board")} />;
}

export function IdeasBoard(props: { chips: BoardChip[]; cards: BoardCard[] }) {
  return (
    <Suspense fallback={<Board {...props} param={null} />}>
      <WithParams {...props} />
    </Suspense>
  );
}
