/** Plain kind label for a product card, from its type. Unknown types show nothing. */
export function kindLabel(type: string | undefined): string | null {
  switch ((type ?? "").toLowerCase()) {
    case "shawl":
      return "Shawl wrap";
    case "stole":
      return "Stole scarf";
    case "scarf":
      return "Scarf";
    case "pouch":
      return "Pouch";
    default:
      return null;
  }
}

/** Width x length in inches from a dimensions string like "40 x 80 in (102 x 203 cm)" or "200 × 70 cm (79 × 28 in)". */
export function parseInches(dimensions: string | undefined): { w: number; l: number } | null {
  if (!dimensions) return null;
  const num = "(\\d+(?:\\.\\d+)?)";
  const pair = new RegExp(`${num}\\s*[x×X]\\s*${num}\\s*(in|inch|inches|"|cm)?`, "g");
  let cmPair: { w: number; l: number } | null = null;
  for (const m of dimensions.matchAll(pair)) {
    const a = parseFloat(m[1]);
    const b = parseFloat(m[2]);
    const unit = (m[3] ?? "").toLowerCase();
    if (unit === "cm") cmPair ??= { w: a / 2.54, l: b / 2.54 };
    else if (unit) return norm(a, b);
  }
  if (cmPair) return norm(cmPair.w, cmPair.l);
  return null;
}

function norm(a: number, b: number) {
  const w = Math.min(a, b);
  const l = Math.max(a, b);
  if (w < 5 || l > 150) return null;
  return { w: Math.round(w), l: Math.round(l) };
}

export type SizeClass = "scarf" | "wrap" | "blanket";

export const SIZE_LINES: Record<SizeClass, string> = {
  scarf: "Wear it like a scarf with a coat, or draped over a dress for dinner out.",
  wrap: "Covers your shoulders and arms: lovely over a dress, or in a chilly restaurant or church.",
  blanket: "Wrap up in it on the couch or at a game, or use it as a throw.",
};

export function sizeClass(w: number): SizeClass {
  return w <= 32 ? "scarf" : w <= 45 ? "wrap" : "blanket";
}
