"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";

export type DrapeStep = { src: string; alt: string; title: string; text: string };

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotion = () => true;

/**
 * Step-by-step draping with arrow buttons: one illustrated step at a time, Back and
 * Next arrows (and tappable dots) walk through the drape. The first paint, visitors
 * who prefer reduced motion, and no-JS visitors get the steps as a plain stacked
 * list instead, so every step is always reachable.
 */
export function DrapeSteps({ steps }: { steps: DrapeStep[] }) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  const [active, setActive] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  if (reducedMotion) {
    return (
      <ol className="mt-5 grid gap-6 sm:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.src} className="flex flex-col">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-sand">
              <Image src={s.src} alt={s.alt} fill sizes="(min-width: 640px) 420px, 90vw" className="object-cover" />
              <span className="absolute bottom-1 left-1 rounded bg-ivory/85 px-1.5 py-0.5 text-[0.65rem] leading-none text-muted">Illustration</span>
            </div>
            <h4 className="mt-3 font-sans text-lg font-semibold leading-snug">
              {i + 1}. {s.title}
            </h4>
            <p className="mt-1 text-base leading-snug">{s.text}</p>
          </li>
        ))}
      </ol>
    );
  }

  const go = (next: number) => setActive(Math.min(steps.length - 1, Math.max(0, next)));
  const step = steps[active];
  const arrowBtn =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-ink px-4 text-base font-medium disabled:cursor-not-allowed disabled:opacity-35";

  return (
    <div className="mt-5">
      <div
        ref={stageRef}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Classic Drape steps"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(active + 1);
          if (e.key === "ArrowLeft") go(active - 1);
        }}
        className="relative mx-auto aspect-square w-full max-w-[430px] overflow-hidden rounded-2xl bg-sand outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {steps.map((s, i) => (
          <Image
            key={s.src}
            src={s.src}
            alt={i === active ? s.alt : ""}
            fill
            sizes="430px"
            loading={i === 0 ? "eager" : "lazy"}
            className={`object-cover transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-0"}`}
            aria-hidden={i !== active}
          />
        ))}
        <span className="absolute bottom-1 left-1 rounded bg-ivory/85 px-1.5 py-0.5 text-[0.65rem] leading-none text-muted">Illustration</span>
      </div>

      <div className="mx-auto max-w-[430px]">
        <div className="mt-4 min-h-24 text-center" aria-live="polite">
          <p className="text-sm font-medium tracking-wide text-muted">
            Step {active + 1} of {steps.length}
          </p>
          <h4 className="mt-1 font-sans text-xl font-semibold leading-snug">{step.title}</h4>
          <p className="mt-1 text-base leading-snug">{step.text}</p>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} className={arrowBtn} aria-label="Previous step">
            <span aria-hidden="true">←</span> Back
          </button>
          <div className="flex gap-2">
            {steps.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to step ${i + 1}: ${s.title}`}
                aria-current={i === active ? "step" : undefined}
                className={`h-3 w-3 rounded-full ${i === active ? "bg-accent" : "bg-line"}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(active + 1)} disabled={active === steps.length - 1} className={arrowBtn} aria-label="Next step">
            Next <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
