import Link from "next/link";

/**
 * Site-wide sale banner (Black Friday, Cyber Monday etc.): one rich ink-and-zari band that also carries the free-shipping
 * line, so phones show a single banner with nothing cut off. Every line wraps. The whole band links to the shop.
 */
export function SaleBanner({ title, text, endsOn, shipping }: { title: string; text?: string; endsOn?: string; shipping?: string }) {
  // Parsed at noon so the date doesn't shift with the time zone (same as ProductPurchase).
  const ends = endsOn
    ? new Date(`${endsOn}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : null;
  const label = `${title}${text ? `: ${text}` : ""}${ends ? `. Ends ${ends}` : ""}${shipping ? `. ${shipping}` : ""}. Shop the sale`;
  return (
    <Link
      href="/shop"
      aria-label={label}
      className="group relative block overflow-hidden border-y border-zari bg-gradient-to-r from-[#10192a] via-indigo-deep to-[#10192a] px-4 py-3 text-ivory sm:py-3.5"
    >
      {/* inset zari hairline */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[3px] h-px bg-zari/50" />
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[3px] h-px bg-zari/50" />
      {/* a soft gold glint that sweeps across the band every few seconds (none with reduced motion) */}
      <span
        aria-hidden="true"
        className="sale-glint pointer-events-none absolute inset-y-0 left-0 hidden w-1/3 bg-[linear-gradient(100deg,transparent,rgba(227,191,128,0.22)_45%,rgba(255,246,220,0.32)_50%,rgba(227,191,128,0.22)_55%,transparent)] motion-safe:block"
      />
      <span className="relative mx-auto flex max-w-6xl items-center justify-center gap-x-6">
        <span className="flex min-w-0 flex-col items-center gap-y-0.5 text-center leading-snug">
          <span className="font-display text-xl tracking-wide sm:text-2xl">
            <span aria-hidden="true" className="sale-twinkle inline-block text-zari-light">✦</span>{" "}
            <span className="bg-[linear-gradient(110deg,var(--color-zari-light)_35%,#fffaf0_50%,var(--color-zari-light)_65%)] bg-[length:200%_100%] bg-clip-text text-transparent motion-safe:animate-[sale-shimmer_3.5s_linear_infinite]">
              {title}
            </span>
          </span>
          {(text || ends) && (
            <span className="text-sm text-ivory sm:text-base">
              {text}
              {ends && <span className="font-medium whitespace-nowrap text-zari-light">{text ? " · " : ""}ends {ends}</span>}
            </span>
          )}
          {shipping && <span className="text-[13px] text-ivory/85 sm:text-sm">{shipping}</span>}
        </span>
        <span className="hidden shrink-0 rounded-full bg-rani px-5 py-1.5 text-sm font-medium tracking-wide whitespace-nowrap text-ivory transition group-hover:bg-accent-dark md:inline">
          Shop the sale →
        </span>
      </span>
    </Link>
  );
}
