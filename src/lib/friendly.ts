/** Display names for the product types: the real words (shawl, stole), explained where they appear (home tiles, guide). Kept here so they can change in one place.
 * Everyday names for the product types, for what shoppers read (nav, footer, home). The admin's own data is unchanged. */
const names: Record<string, string> = {
  shawl: "Shawls & wraps",
  stole: "Stoles & scarves",
  scarf: "Scarves",
  pouch: "Pouches",
};

export const friendlyType = (value: string | undefined, fallbackPlural: string): string => (value && names[value.toLowerCase()]) || fallbackPlural;
