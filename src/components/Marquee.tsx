/** Endless slow ribbon of everyday uses, repeated to fill the width. */
export function Marquee({ items: uses }: { items: string[] }) {
  const list = uses.length ? uses : [];
  if (!list.length) return null;
  const ribbon = Array.from({ length: Math.ceil(10 / list.length) }, () => list).flat();
  const items = ribbon.map((label, i) => (
    <span key={`${label}-${i}`} className="flex shrink-0 items-center gap-3 pr-8">
      <span className="font-display text-xl md:text-2xl">{label}</span>
      <span className="pl-5 text-zari-light" aria-hidden="true">
        ✦
      </span>
    </span>
  ));
  return (
    <div className="marquee overflow-hidden bg-accent py-4 text-ivory" aria-label={`Wear it for: ${list.join(", ")}`}>
      <div className="marquee-track flex w-max">
        <div className="flex">{items}</div>
        <div className="flex" aria-hidden="true">
          {items}
        </div>
      </div>
    </div>
  );
}
