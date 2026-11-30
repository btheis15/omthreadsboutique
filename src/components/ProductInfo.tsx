"use client";

import { useId, useState } from "react";

const toggle = "mt-2 inline-flex min-h-11 items-center text-[1rem] font-medium underline underline-offset-4";

/** "Details at a glance": label muted, value normal, hairline rows. First six rows; the rest open with one tap (all of it stays in the page). */
export function DetailsGlance({ title, rows, notes = [], limit = 6 }: { title: string; rows: { label: string; value: string }[]; notes?: string[]; limit?: number }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!rows.length) return null;
  const extra = rows.length - limit;
  return (
    <section className="mt-8" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="mb-2 text-xl">
        {title}
      </h2>
      <dl id={id} className="border-t border-line text-[1rem] leading-snug">
        {rows.map((r, i) => (
          <div key={r.label + i} className={`grid grid-cols-[6.5rem_1fr] gap-x-4 border-b border-line py-2.5 md:grid-cols-[8rem_1fr] ${i >= limit && !open ? "hidden" : ""}`}>
            <dt className="text-muted">{r.label}</dt>
            <dd>{r.value}</dd>
          </div>
        ))}
      </dl>
      {notes.map((n) => (
        <p key={n} className="mt-2 text-sm text-muted">
          {n}
        </p>
      ))}
      {extra > 0 && (
        <button type="button" className={toggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? "Show fewer details" : "Show all details"}
        </button>
      )}
    </section>
  );
}

/** "About this piece": the first paragraph, with the rest one tap away. All text is in the page either way. */
export function AboutPiece({ title, paragraphs, children }: { title: string; paragraphs: string[]; children?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!paragraphs.length && !children) return null;
  const [first, ...rest] = paragraphs;
  return (
    <section className="mt-8" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="mb-2 text-xl">
        {title}
      </h2>
      <div className="space-y-3 text-[1rem] leading-relaxed text-ink/90">
        {first && <p className="whitespace-pre-line">{first}</p>}
        {rest.length > 0 && (
          <div id={id} className={`space-y-3 ${open ? "" : "hidden"}`}>
            {rest.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
        )}
      </div>
      {rest.length > 0 && (
        <button type="button" className={toggle} aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
          {open ? "Show less" : "Read more"}
        </button>
      )}
      {children}
    </section>
  );
}

/** A small text toggle that opens something already in the page (collapsed until tapped). */
export function Reveal({ label, openLabel, children, className = "" }: { label: string; openLabel?: string; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="inline-flex min-h-11 items-center gap-1 text-[1rem] font-medium underline underline-offset-4">
        {open ? (openLabel ?? label) : label}
        <span aria-hidden="true" className={`text-sm transition-transform ${open ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      <div id={id} className={open ? "" : "hidden"}>
        {children}
      </div>
    </div>
  );
}
