"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";

export type StyleStep = { src: string; alt: string; title: string; text: string };
export type WearStyle = { id: string; name: string; steps: StyleStep[] };

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export function StyleStepper({ styles }: { styles: WearStyle[] }) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
  const [styleIndex, setStyleIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);

  if (reducedMotion) {
    return (
      <div className="mt-5 space-y-4">
        {styles.map((style, si) => (
          <details key={style.id} open={si === 0} className="rounded-2xl border border-line bg-white p-4">
            <summary className="cursor-pointer font-sans text-lg font-semibold">{style.name}</summary>
            <ol className="mt-4 grid gap-5 sm:grid-cols-2">
              {style.steps.map((step, i) => (
                <li key={step.src}>
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-sand">
                    <Image src={step.src} alt={step.alt} fill sizes="(min-width: 640px) 400px, 100vw" className="object-cover" />
                  </div>
                  <p className="mt-2 font-sans font-semibold">
                    Step {i + 1}: {step.title}
                  </p>
                  <p className="mt-1 text-base">{step.text}</p>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    );
  }

  const style = styles[styleIndex];
  const steps = style.steps;
  const step = steps[stepIndex];
  const last = steps.length - 1;
  const go = (next: number) => setStepIndex(Math.min(Math.max(next, 0), last));
  const pickStyle = (i: number) => {
    setStyleIndex(i);
    setStepIndex(0);
  };

  const arrowButton =
    "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-base font-medium hover:border-ink disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="style-picker" className="font-sans font-semibold">
          Pick a style:
        </label>
        <select
          id="style-picker"
          value={styleIndex}
          onChange={(e) => pickStyle(Number(e.target.value))}
          className="min-h-11 rounded-full border border-line bg-white px-4 text-base"
        >
          {styles.map((s, i) => (
            <option key={s.id} value={i}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div
        className="mt-4 rounded-2xl border border-line bg-white p-4"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={`${style.name}, step by step`}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") go(stepIndex - 1);
          if (e.key === "ArrowRight") go(stepIndex + 1);
        }}
      >
        <div className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-xl bg-sand">
          {steps.map((s, i) => (
            <Image
              key={s.src}
              src={s.src}
              alt={s.alt}
              fill
              sizes="(min-width: 768px) 520px, 100vw"
              loading={i === 0 ? "eager" : "lazy"}
              aria-hidden={i !== stepIndex}
              className={`object-cover transition-opacity duration-500 ${i === stepIndex ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>

        <div aria-live="polite" className="mx-auto mt-4 max-w-[520px]">
          <p className="text-sm font-medium tracking-wide text-muted uppercase">
            {style.name} · Step {stepIndex + 1} of {steps.length}
          </p>
          <p className="mt-1 font-sans text-lg font-semibold">{step.title}</p>
          <p className="mt-1 text-base">{step.text}</p>
        </div>

        <div className="mx-auto mt-4 flex max-w-[520px] items-center justify-between gap-3">
          <button type="button" onClick={() => go(stepIndex - 1)} disabled={stepIndex === 0} aria-label={`Previous step of ${style.name}`} className={arrowButton}>
            <span aria-hidden="true">←</span> Back
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label={`Steps of ${style.name}`}>
            {steps.map((s, i) => (
              <button
                key={s.src}
                type="button"
                role="tab"
                aria-selected={i === stepIndex}
                aria-label={`Step ${i + 1}: ${s.title}`}
                onClick={() => go(i)}
                className={`h-2.5 w-2.5 rounded-full ${i === stepIndex ? "bg-accent" : "bg-line hover:bg-muted"}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(stepIndex + 1)} disabled={stepIndex === last} aria-label={`Next step of ${style.name}`} className={arrowButton}>
            Next <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
