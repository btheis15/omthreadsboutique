export type Warmth = 1 | 2 | 3;

export const WARMTH: Record<Warmth, { label: string; hint: string }> = {
  1: { label: "Light layer", hint: "About as warm as a light cardigan" },
  2: { label: "Everyday warm", hint: "Like your favorite sweater" },
  3: { label: "Extra warm", hint: "Like a cozy winter blanket" },
};

export const warmthLabel = (w?: number) => (w === 1 || w === 2 || w === 3 ? WARMTH[w].label : undefined);

export function parseWarmth(v: unknown): Warmth | undefined {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 ? n : undefined;
}
