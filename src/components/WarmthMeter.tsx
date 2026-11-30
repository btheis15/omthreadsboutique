import { WARMTH, type Warmth } from "@/lib/warmth";

/** Three small marks (filled count = warmth). Decorative; the text carries the meaning. */
export function WarmthMarks({ warmth, size = 12, className = "" }: { warmth: Warmth; size?: number; className?: string }) {
  return (
    <svg width={size * 3 + 6} height={size} viewBox={`0 0 ${size * 3 + 6} ${size}`} aria-hidden="true" className={`shrink-0 ${className}`}>
      {[1, 2, 3].map((i) => (
        <path
          key={i}
          transform={`translate(${(i - 1) * (size + 3)} 0) scale(${size / 12})`}
          d="M6 .8C7 3 10.2 4.6 10.2 7.8A4.2 4.2 0 0 1 1.8 7.8C1.8 6.2 2.6 5.2 3.4 4.4 3.4 5.6 4 6.2 4.6 6.4 4.3 4 5 2.2 6 .8Z"
          fill={i <= warmth ? "#b0603a" : "none"}
          stroke="#b0603a"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}

/** Product page / filter / home: marks + label, optional hint. Accessible text: "Warmth 2 of 3: Everyday warm". */
export function WarmthMeter({ warmth, hint = true, className = "" }: { warmth: Warmth; hint?: boolean; className?: string }) {
  const w = WARMTH[warmth];
  return (
    <p className={`flex items-center gap-2.5 text-[0.95rem] leading-snug ${className}`}>
      <span className="sr-only">{`Warmth ${warmth} of 3: ${w.label}`}</span>
      <WarmthMarks warmth={warmth} size={16} />
      <span aria-hidden="true">
        <span className="font-medium">{w.label}</span>
        {hint && <span className="text-ink/75">{` · ${w.hint}`}</span>}
      </span>
    </p>
  );
}
