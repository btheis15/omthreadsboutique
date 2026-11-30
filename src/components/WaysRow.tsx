"use client";
import { useEffect, useRef, useState } from "react";

/** A swipe row (snap scrolling) with light prev/next arrows on wide screens, shown only when there is more than fits. */
export function WaysRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setMore(el.scrollWidth > el.clientWidth + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const go = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: "smooth" });
  const btn = "hidden h-10 w-10 items-center justify-center rounded-full border border-line bg-ivory text-xl text-ink hover:bg-sand";
  return (
    <div className="relative">
      <ul ref={ref} className="no-scrollbar -mx-4 flex scroll-px-4 snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:scroll-px-0 md:gap-6 md:px-0">
        {children}
      </ul>
      {more && (
        <div className="mt-3 hidden justify-end gap-2 md:flex">
          <button type="button" aria-label="Previous" onClick={() => go(-1)} className={`${btn} md:flex`}>←</button>
          <button type="button" aria-label="Next" onClick={() => go(1)} className={`${btn} md:flex`}>→</button>
        </div>
      )}
    </div>
  );
}
