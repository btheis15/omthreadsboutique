"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useImageTint } from "@/lib/tint";
import { SHOW_IMAGE_EVENT } from "@/lib/variants";

/**
 * The stage behind the product hero, like the home showcase: a clear color wash behind the product hero (breadcrumb, gallery, title).
 * It takes its color from the photo being shown and glides to the next color
 * when another option is picked. The wash is full-bleed and fades into ivory
 * at the bottom so no hard line is left behind.
 */
export function ProductTint({ initialPhoto, word, children }: { initialPhoto?: string | null; /** Very faint huge word behind the gallery (the craft or kind), like the home showcase. */ word?: string; children: ReactNode }) {
  const [photo, setPhoto] = useState<string | null>(initialPhoto ?? null);
  const tint = useImageTint(photo);

  useEffect(() => {
    const onShow = (e: Event) => {
      const url = (e as CustomEvent<{ url?: string }>).detail?.url;
      if (url) setPhoto(url);
    };
    window.addEventListener(SHOW_IMAGE_EVENT, onShow);
    return () => window.removeEventListener(SHOW_IMAGE_EVENT, onShow);
  }, []);

  return (
    // --tint is set here (not on the wash) so the option panel inside picks up the same color.
    <div
      className="relative isolate [transition:--tint_0.9s_var(--ease-soft)] motion-reduce:transition-none md:-mt-8 md:pt-8"
      style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
    >
      <div
        aria-hidden="true"
        className="tint-stage pointer-events-none absolute top-0 left-1/2 -z-10 h-[34rem] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,#000_60%,transparent)] md:h-[52rem]"
      />
      {word && (
        <div aria-hidden="true" className="pointer-events-none absolute top-[17rem] left-0 -z-10 hidden w-[53.5%] -translate-y-1/2 overflow-hidden text-center select-none md:block">
          <div className="sc-word font-display text-[clamp(8rem,18vw,16rem)] leading-none tracking-tight whitespace-nowrap text-ink/[0.05] uppercase">{word}</div>
        </div>
      )}
      {children}
    </div>
  );
}
