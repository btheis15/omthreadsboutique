"use client";

import { useEffect, useId, useRef, useState } from "react";
import { WARMTH, type Warmth } from "@/lib/warmth";

/** Three flames (filled count = warmth). Filled = solid, empty = light outline. Decorative; the words carry the meaning. */
export function WarmthMarks({ warmth, size = 12, className = "" }: { warmth: Warmth; size?: number; className?: string }) {
  return (
    <svg width={size * 3 + 6} height={size} viewBox={`0 0 ${size * 3 + 6} ${size}`} aria-hidden="true" className={`shrink-0 ${className}`}>
      {[1, 2, 3].map((i) => (
        <path
          key={i}
          transform={`translate(${(i - 1) * (size + 3)} 0) scale(${size / 12})`}
          d="M6 .8C7 3 10.2 4.6 10.2 7.8A4.2 4.2 0 0 1 1.8 7.8C1.8 6.2 2.6 5.2 3.4 4.4 3.4 5.6 4 6.2 4.6 6.4 4.3 4 5 2.2 6 .8Z"
          fill={i <= warmth ? "#b0603a" : "none"}
          stroke={i <= warmth ? "#b0603a" : "#dcc3b3"}
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

const COMPARE: Record<Warmth, string> = {
  1: "about as warm as a light cardigan",
  2: "like your favorite sweater",
  3: "like a cozy winter blanket",
};

/** Product page: tap to see what the flames mean. */
export function WarmthMeter({ warmth, className = "" }: { warmth: Warmth; hint?: boolean; className?: string }) {
  const w = WARMTH[warmth];
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="-ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-lg px-1 text-[0.95rem] leading-snug"
      >
        <WarmthMarks warmth={warmth} size={16} />
        <span className="font-medium">{w.label}</span>
        <span aria-hidden="true" className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-ink/50 text-[0.7rem] font-semibold text-ink/70">i</span>
        <span className="sr-only">{`. Warmth ${warmth} of 3. Tap to see what this means.`}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/30 md:bg-transparent" onClick={close} aria-hidden="true" />
          <div
            id={id}
            role="dialog"
            aria-label="How warm is it?"
            className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border border-line bg-ivory p-5 pb-8 shadow-2xl md:absolute md:inset-auto md:left-0 md:top-full md:mt-1 md:w-[22rem] md:rounded-2xl md:pb-5"
          >
            <div className="flex items-center justify-between">
              <p className="font-display text-xl">How warm is it?</p>
              <button ref={closeBtn} type="button" onClick={close} aria-label="Close" className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <ul className="mt-2 space-y-1.5">
              {([1, 2, 3] as Warmth[]).map((n) => (
                <li key={n} aria-current={n === warmth ? "true" : undefined} className={`rounded-xl px-3 py-2 ${n === warmth ? "bg-sand ring-1 ring-accent" : ""}`}>
                  <div className="flex items-center gap-2.5">
                    <WarmthMarks warmth={n} size={14} />
                    <span className="font-medium">{WARMTH[n].label}</span>
                  </div>
                  <p className="mt-0.5 text-[0.95rem] text-ink/80">{COMPARE[n][0].toUpperCase() + COMPARE[n].slice(1)}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted">Based on the fabric, weight and size.</p>
          </div>
        </>
      )}
    </div>
  );
}
