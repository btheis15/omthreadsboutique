"use client";

import type { CSSProperties, ReactNode } from "react";
import { useImageTint } from "@/lib/tint";

/**
 * The tinted surface of an idea card. Tinted from the PRODUCT photo (same-origin), lifts on hover,
 * presses on tap, and rises in with the scroll reveal. The whole-card link is an overlay inside `children`.
 */
export function IdeaCardShell({ src, index, children }: { src?: string; index: number; children: ReactNode }) {
  const tint = useImageTint(src);
  return (
    <div
      data-reveal
      className="[--i:var(--i-sm)] md:[--i:var(--i-md)]"
      style={{ "--i-sm": index % 2, "--i-md": index % 4 } as CSSProperties}
    >
      <div
        className="tint-surface group relative rounded-2xl border p-2 shadow-[0_1px_0_rgba(35,49,66,0.04)] [transition:translate_400ms_var(--ease-spring),scale_400ms_var(--ease-spring),box-shadow_500ms_var(--ease-soft),--tint_0.9s_var(--ease-soft)] active:scale-[0.98] motion-safe:hover:-translate-y-1 hover:shadow-[0_16px_32px_-18px_rgba(35,49,66,0.4)] motion-reduce:transition-none md:p-2.5"
        style={tint ? ({ "--tint": tint } as CSSProperties) : undefined}
      >
        {children}
      </div>
    </div>
  );
}
