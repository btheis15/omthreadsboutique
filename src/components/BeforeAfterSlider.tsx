"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";

/**
 * Before/after comparison over a matched photo pair: the "after" photo fills
 * the frame and the "before" photo is clipped to the left of the handle.
 * Drag with a pointer, or focus the handle and use the arrow keys.
 */
export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeAlt,
  afterAlt,
}: {
  beforeSrc: string;
  afterSrc: string;
  beforeAlt: string;
  afterAlt: string;
}) {
  const [pos, setPos] = useState(50);
  const frameRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const setFromClientX = useCallback((clientX: number) => {
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPos(Math.min(100, Math.max(0, pct)));
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    frameRef.current?.setPointerCapture(e.pointerId);
    setFromClientX(e.clientX);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) setFromClientX(e.clientX);
  };
  const stopDragging = () => {
    draggingRef.current = false;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    let next: number | null = null;
    switch (e.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = pos - step;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = pos + step;
        break;
      case "PageDown":
        next = pos - 10;
        break;
      case "PageUp":
        next = pos + 10;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = 100;
        break;
      default:
        return;
    }
    e.preventDefault();
    setPos(Math.min(100, Math.max(0, next)));
  };

  const rounded = Math.round(pos);

  return (
    <div
      ref={frameRef}
      className="relative aspect-[16/9] w-full cursor-ew-resize touch-none overflow-hidden rounded-2xl bg-sand select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
    >
      {/* After (full frame) */}
      <Image src={afterSrc} alt={afterAlt} fill sizes="(min-width: 768px) 1024px, 100vw" className="object-cover" draggable={false} />
      {/* Before (clipped to the left of the handle) */}
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} aria-hidden="true">
        <Image src={beforeSrc} alt="" fill sizes="(min-width: 768px) 1024px, 100vw" className="object-cover" draggable={false} />
      </div>

      <span className="absolute top-3 left-3 rounded-full bg-ink/60 px-3 py-1 text-xs font-medium tracking-wide text-ivory uppercase" aria-hidden="true">
        Before
      </span>
      <span className="absolute top-3 right-3 rounded-full bg-ink/60 px-3 py-1 text-xs font-medium tracking-wide text-ivory uppercase" aria-hidden="true">
        After
      </span>
      <span className="sr-only">{beforeAlt}</span>

      {/* Handle */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Compare before and after: drag, or use the arrow keys, to reveal the shawl on the couch"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
        aria-valuetext={`${rounded}% before, ${100 - rounded}% after`}
        onKeyDown={onKeyDown}
        className="group absolute inset-y-0 z-10 w-10 -translate-x-1/2 cursor-ew-resize focus:outline-none"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ivory shadow-[0_0_0_1px_rgba(0,0,0,0.25)]" aria-hidden="true" />
        <span className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ivory text-ink shadow-md ring-1 ring-ink/20 group-focus-visible:ring-2 group-focus-visible:ring-accent" aria-hidden="true">
          <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 1 1 6l5 5" />
            <path d="m14 1 5 5-5 5" />
          </svg>
        </span>
      </div>
    </div>
  );
}
