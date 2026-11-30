import type { PortableTextBlock } from "next-sanity";

/** A type's stable `value` from the admin's Types list (e.g. "stole"); the list is editable, so any string. */
export type ProductType = string;

/** The admin's editable product lists (feed `lists`), see src/lib/lists.ts. */
export type TypeItem = { value: string; label: string; plural: string; slug: string; blurb: string };
export type ColorItem = { value: string; label: string; hex: string };
export type MaterialItem = { value: string; label: string };
export type CraftItem = { value: string; label: string; hindi: string; region: string; summary: string; story: string };
export type StyleItem = { value: string; label: string };
export type Lists = { types: TypeItem[]; colors: ColorItem[]; materials: MaterialItem[]; crafts: CraftItem[]; styles: StyleItem[] };

export type SwatchPattern = "weave" | "stripe" | "paisley" | "plain" | "jaali" | "bandhani" | "block";

export type ProductImage = {
  /** Sanity CDN URL. When absent, a generated textile swatch is shown. */
  url?: string;
  alt: string;
  /** Low-quality blurred placeholder (data URL) from Sanity. */
  lqip?: string;
  /** Live Photo: a short silent clip that plays once over the still */
  live?: string;
  /** The option value (e.g. a color) this photo shows; no tag = shown for every option */
  color?: string;
  swatch?: { base: string; accent: string; pattern: SwatchPattern };
  /**
   * What the picture is: "real" = a photo of the piece, "ai_edited" = a real photo edited with AI, "ai" = AI-made.
   * Absent = unmarked (ordered like a real photo, never labeled). Feed field.
   */
  source?: ImageSource;
};

export type ImageSource = "real" | "ai" | "ai_edited";

/**
 * One combination of options (e.g. Color: Teal), with its own stock and,
 * when it differs, its own price and photo. Same as a variation on Etsy.
 */
export type ProductVariant = {
  id: string;
  /** One value per option name, in order, e.g. ["Teal"] or ["Teal", "Large"] */
  values: string[];
  /** undefined = made to order, 0 = sold out */
  stock?: number;
  /** How many of `stock` are in India (the rest are in the US). Absent = none (or, from an older feed, see shipsFrom). Feed field. */
  stockIn?: number;
  /** When absent, the product's price */
  price?: number;
  /** On a website sale: the regular price, shown struck through */
  compareAtPrice?: number;
  image?: ProductImage;
  /** Where this option ships from; absent/null = same as the product. Feed field, may not exist yet. */
  shipsFrom?: "US" | "IN" | null;
};

export type Product = {
  id: string;
  slug: string;
  title: string;
  type: ProductType;
  price: number;
  compareAtPrice?: number;
  /** A website sale's last day (YYYY-MM-DD), when it has one */
  saleEndsOn?: string;
  images: ProductImage[];
  shortDescription: string;
  description?: PortableTextBlock[] | string[];
  colors: string[];
  material?: string;
  /** Craft value, see the crafts list in src/lib/lists.ts */
  craft?: string;
  /** 0-2 values from lists.styles (feed product.styles). */
  styles?: string[];
  /** 1 light layer, 2 everyday warm, 3 extra warm (feed product.warmth). */
  warmth?: 1 | 2 | 3;
  /** Where it was made, e.g. "Srinagar, Kashmir" */
  origin?: string;
  /** Optional short video (Sanity file URL) shown in the gallery */
  videoUrl?: string;
  /** The piece's videos, any number and length, with the still frame shown before play (Om Threads admin) */
  videos?: { url: string; poster?: string; color?: string }[];
  dimensions?: string;
  care?: string;
  /** undefined = made to order / unlimited, 0 = sold out. With options, the total of theirs. */
  stock?: number;
  /** How many of `stock` are in India (the rest are in the US); absent = none. With options, the total of theirs. Feed field. */
  stockIn?: number;
  /** Option names, e.g. ["Color"] (up to three), when the piece comes in options */
  options?: string[];
  variants?: ProductVariant[];
  /** "IN" = stored in India: flat shipping, arranged by hand. Absent/null = ships from the US shop. */
  shipsFrom?: "IN" | null;
  etsyUrl?: string;
  collections: string[];
  featured: boolean;
  isNew: boolean;
  publishedAt: string;
  seoTitle?: string;
  seoDescription?: string;
};

export type Collection = {
  slug: string;
  title: string;
  description?: string;
  image?: ProductImage;
};

/** A photo on a page, with its size so it can be shown whole (never cropped). */
export type PagePhoto = ProductImage & { url: string; width: number; height: number; caption?: string };

export type ContentSection = { heading?: string; paragraphs: string[]; photos?: PagePhoto[] };

export type ContentPage = {
  slug: string;
  title: string;
  intro?: string;
  /** Rich text from Sanity, or plain sections from the built-in defaults. */
  body: PortableTextBlock[] | ContentSection[];
  /** Photos under the intro (photos that go with a section are in that section). */
  photos?: PagePhoto[];
};

export type Testimonial = {
  id: string;
  quote: string;
  name: string;
  location?: string;
  product?: string;
  /** Star rating 1-5, when the admin sends one (older feeds don't). */
  rating?: number;
  /** The reviewer's email matched a paid website order. */
  verified?: boolean;
  source?: "site" | "owner";
};

/** A review pulled from the Etsy shop. Etsy gives no buyer names, so none is stored. */
export type EtsyReview = {
  id: string;
  rating: number;
  text: string;
  date: string;
  listingTitle?: string;
  productSlug?: string;
};

export type SiteSettings = {
  announcement?: string;
  email?: string;
  instagramUrl?: string;
  whatsapp?: string;
  freeShippingThreshold: number;
  returnDays: number;
  shipsWithin: string;
  heroTitle?: string;
  heroSubtitle?: string;
  heroImage?: ProductImage;
  /** The hero slideshow, in order (feed `settings.heroImages`). Empty = use heroImage. */
  heroImages?: ProductImage[];
  heroVideoUrl?: string;
  etsyRating?: number;
  etsyReviewCount?: number;
  /** The owner's Hot Sale pieces (product ids, up to 2, in order), shown under the home page hero. */
  hotSale?: string[];
  /** What the site calls them (admin: Site settings → Hot Sale → Heading); empty = "Hot sale". */
  hotSaleHeading?: string;
  /** The home page's Featured carousel, in order: each a product and, optionally, one of its options (feed `settings.featured`). Missing = no carousel. */
  featured?: { productId: string; variantId: string | null }[];
  /** Show the New arrivals carousel on the home page (feed `settings.homeNewArrivals`); off unless true. */
  homeNewArrivals?: boolean;
  /** The PUBLIC Meta (Facebook / Instagram) pixel id, digits only; absent when the owner hasn't set one (feed `settings.metaPixelId`). */
  metaPixelId?: string;
  /** Site-wide sale banner (e.g. Black Friday), shown above the top strips. Present in the feed only while it should show (feed `settings.saleBanner`). `endsOn` is YYYY-MM-DD. */
  saleBanner?: { title: string; text?: string; endsOn?: string };
};

/** A shipping option at checkout (from the Om Threads admin's Checkout setup). */
export type ShippingRate = {
  id: string;
  label: string;
  cents: number;
  /** The price for an order of two or more items, when it differs. */
  multiCents?: number | null;
  /** Free when the items come to at least this much. */
  freeOverCents: number | null;
  minDays: number;
  maxDays: number;
};

/**
 * The website's own checkout, when the admin has it on. "test" is only open
 * to people with the tester link (a cookie whose hash matches testerHash).
 */
export type CheckoutInfo = {
  mode: "test" | "live";
  /** stripe: cards, Apple Pay, Google Pay, UPI · paypal: PayPal and Venmo · bch: Bitcoin Cash (Prompt.cash) · exodus: stablecoins · zelle, venmo: confirmed by hand */
  providers: ("stripe" | "paypal" | "bch" | "exodus" | "zelle" | "venmo")[];
  /** How long a Bitcoin Cash price is held, and what a test order pays (BCH has no test network). */
  /** receipts: shoppers can get their receipt as an Om Receipt CashToken. */
  bch?: { minutes: number; testCents: number; receipts?: boolean };

  /** PayPal's public client id and its JavaScript SDK (v6) address. */
  paypal?: { clientId: string; sdkUrl: string };
  /** Stripe's public key for this mode, and whether the Apple Pay / Google Pay button can be offered on the checkout page. */
  stripe?: { publishableKey: string; express: boolean };
  /** How long a Zelle order holds the pieces. */
  zelle?: { holdHours: number };
  /** How long a Venmo order holds the pieces. */
  venmo?: { holdHours: number };
  countries: { code: string; name: string; rates: ShippingRate[]; /** Live carrier rates apply to this country right now (`rates` is then only the fallback). */ live?: boolean }[];
  /** Local pickup, when the shop offers it (the charge replaces shipping). */
  pickup?: { label: string; cents: number; details: string } | null;
  /** Personal delivery within `miles` of the shop, when offered. */
  /** Flat shipping for an order with a piece that ships from India (cents); absent = 1500. */
  india?: { cents: number; /** Shipping within India for the pieces that ship from India (cents); absent = 0 (free). */ domesticCents?: number; /** Selling India-stored pieces to Indian addresses is switched on; absent = off. */ domesticSales?: boolean } | null;
  delivery?: { label: string; cents: number; miles: number; from?: string | null; note: string } | null;
  /** Sales tax is added on the payment page (Stripe Tax). */
  taxAdded: boolean;
  /** What shoppers can pay with through Exodus Pay, e.g. "USDC or USDT" (set in the admin). */
  exodusCoins?: string;
  testerHash?: string;
  /** Typed coupon codes: at least one is switched on, so checkout offers a code box. */
  couponCodes?: boolean;
  /** Sales partners: open for sign-ups (their sales are paid with Bitcoin Cash), at this commission. */
  /** Free gift with purchase (e.g. a free pouch with 2+ items): present only while the offer is on and the gift is in stock. The product, its options and stock come from the catalog. `endsOn` is YYYY-MM-DD. */
  freeGift?: { productId: string; minItems: number; endsOn: string | null; label: string };
  partners?: { ratePercent: number; business: { name: string; address: string | null; email: string | null } };
};
