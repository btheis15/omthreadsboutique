import type { NextConfig } from "next";

const shopApiUrl = (process.env.SHOP_API_URL ?? "").replace(/\/$/, "");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [new URL("https://cdn.sanity.io/images/**")],
  },
  // Photos and videos uploaded in the Om Threads admin live on the Mac mini.
  // Serving them through this site keeps one domain and lets Vercel's CDN
  // cache them (the files never change, see omthreads-admin/src/public-app.js).
  // PayPal's and Venmo's buttons open a window that has to be able to talk back to the checkout page.
  async headers() {
    return [{ source: "/checkout", headers: [{ key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" }] }];
  },
  // What wallets show for the shop's token (its name, symbol and icon) is published on this site's address, and
  // served by the Mac mini too (omthreads-admin: Checkout setup → Rewards).
  async redirects() {
    // The Pouch category's address before plurals learned "-es".
    return [
      { source: "/shop/pouchs", destination: "/shop/pouches", permanent: true },
      // The embroidered-border shawl's address before "golden" was dropped from its name (the embroidery isn't gold).
      { source: "/product/pure-wool-shawl-with-golden-embroidered-border", destination: "/product/wool-blend-shawl-with-embroidered-border", permanent: true },
      { source: "/go/pure-wool-shawl-with-golden-embroidered-border", destination: "/go/wool-blend-shawl-with-embroidered-border", permanent: true },
    ];
  },
  async rewrites() {
    return shopApiUrl
      ? [
          { source: "/media/:path*", destination: `${shopApiUrl}/media/:path*` },
          { source: "/bcmr/:path*", destination: `${shopApiUrl}/bcmr/:path*` },
        ]
      : [];
  },
};

export default nextConfig;
