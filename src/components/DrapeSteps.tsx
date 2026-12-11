"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type DrapeStep = { src: string; alt: string; title: string; text: string };

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const getServerReducedMotion = () => true;

/**
 * Scroll-step draping: a pinned stage where scrolling walks through the steps of one
 * drape — a light, discrete cousin of a scroll film (four stills, not hundreds of
 * frames), after the Scrolltide ai-studio patterns. The first paint, and visitors who
 * prefer reduced motion, get the steps as a plain stacked list instead.
 */
export function DrapeSteps({ steps }: { steps: DrapeStep[] }) {
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, getServerReducedMotion);
  const pinned = !reducedMotion;
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pinned) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = trackRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const total = rect.height - window.innerHeight;
        const p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
        setActive(Math.min(steps.length - 1, Math.floor(p * steps.length)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pinned, steps.length]);

  if (!pinned) {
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

  const step = steps[active];
  return (
    <div ref={trackRef} className="relative" style={{ height: `${steps.length * 100}svh` }}>
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center py-6">
        <div className="relative aspect-square w-full max-w-[430px] overflow-hidden rounded-2xl bg-sand">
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
        <div className="mt-4 min-h-24 max-w-[430px] text-center" aria-live="polite">
          <p className="text-sm font-medium tracking-wide text-muted">
            Step {active + 1} of {steps.length}
          </p>
          <h4 className="mt-1 font-sans text-xl font-semibold leading-snug">{step.title}</h4>
          <p className="mt-1 text-base leading-snug">{step.text}</p>
        </div>
        <div className="mt-2 flex gap-2" aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={`h-2 w-2 rounded-full ${i === active ? "bg-accent" : "bg-line"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
