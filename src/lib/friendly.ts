/** Everyday names for the product types, for what shoppers read (nav, footer, home). The admin's own data is unchanged. */
const names: Record<string, string> = {
  shawl: "Shawls & wraps",
  stole: "Scarf wraps",
  scarf: "Scarves",
  pouch: "Pouches",
};

export const friendlyType = (value: string | undefined, fallbackPlural: string): string => (value && names[value.toLowerCase()]) || fallbackPlural;
