import Link from "next/link";
import { SIZE_LINES, parseInches, sizeClass } from "@/lib/kind-label";

const WOMAN = 65; // inches tall

/** "What am I looking at": the piece drawn to scale beside a 5'5" woman, one plain size line, and a link to the how-to page. */
export function SizeFigure({ dimensions, type, waysAnchor }: { dimensions?: string; type?: string; waysAnchor?: boolean }) {
  if (type === "pouch") return null;
  const size = parseInches(dimensions);
  if (!size) return null;
  const { w, l } = size;
  const H = Math.max(l, WOMAN) + 4;
  const floor = H - 2;
  const fx = 14; // figure centre x
  const px = 32; // piece left edge
  const W = px + w + 4;
  const top = floor - WOMAN;
  const sh = top + 10; // shoulder line
  const px2 = (n: number) => n;
  return (
    <div className="mt-3 rounded-xl border border-line bg-sand/60 p-3">
      <div className="flex items-center gap-3">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`The piece is ${w} by ${l} inches, drawn to scale next to a woman 5 foot 5 inches tall.`}
          className="h-[7.5rem] w-auto shrink-0 text-ink"
          style={{ aspectRatio: `${W} / ${H}` }}
        >
          <g fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" strokeLinejoin="round" opacity="0.8">
            <circle cx={px2(fx)} cy={top + 5} r="5" />
            <path d={`M${fx - 2} ${top + 10} L${fx - 2} ${sh} M${fx + 2} ${top + 10} L${fx + 2} ${sh}`} />
            <path d={`M${fx - 2} ${sh} L${fx - 9} ${sh + 3} L${fx - 10} ${sh + 22} M${fx + 2} ${sh} L${fx + 9} ${sh + 3} L${fx + 10} ${sh + 22}`} />
            <path d={`M${fx - 6} ${sh + 3} L${fx - 5} ${sh + 16} L${fx - 12} ${floor - 12} L${fx + 12} ${floor - 12} L${fx + 5} ${sh + 16} L${fx + 6} ${sh + 3}`} />
            <path d={`M${fx - 4} ${floor - 12} L${fx - 4} ${floor} M${fx + 4} ${floor - 12} L${fx + 4} ${floor}`} />
            <path d={`M2 ${floor} H${W - 2}`} strokeDasharray="1.5 2" opacity="0.5" />
          </g>
          <rect x={px} y={floor - l} width={w} height={l} rx="1" fill="#b0603a" fillOpacity="0.22" stroke="#b0603a" strokeWidth="1" />
          <text x={px + w / 2} y={floor - l / 2} textAnchor="middle" fontSize={Math.max(5, Math.min(8, w / 5))} fill="currentColor" fontWeight="600">
            {w} in
          </text>
          <text x={px + w / 2} y={floor - l / 2 + 9} textAnchor="middle" fontSize={Math.max(5, Math.min(8, w / 5))} fill="currentColor">
            × {l} in
          </text>
        </svg>
        <div className="min-w-0 text-[0.95rem] leading-snug text-ink/90">
          <p>{SIZE_LINES[sizeClass(w)]}</p>
          <p className="mt-1 text-sm text-muted">Drawn to scale next to a woman 5&apos;5&quot; tall.</p>
          {waysAnchor ? (
            <a href="#ways-to-wear" className="mt-1 inline-block font-medium underline underline-offset-4">
              See ways to wear it ↓
            </a>
          ) : (
            <Link href="/how-to-wear" className="mt-1 inline-block font-medium underline underline-offset-4">
              8 easy ways to wear it →
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
