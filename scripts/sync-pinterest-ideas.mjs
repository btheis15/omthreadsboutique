// Syncs the owner's Pinterest ideas into src/data/ideas.json.
// Run: node scripts/sync-pinterest-ideas.mjs
// Optional, for the product-mismatch table: SHOP_API_URL and SHOP_API_TOKEN (read from the environment only).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "ideas.json");
const UA = "Mozilla/5.0 (Macintosh)";
const USER = "omthreadsboutique";
const BOARDS = [
  ["one-shawl-many-uses", "One Shawl, Many Uses"],
  ["ways-to-wear-a-shawl", "Ways to Wear"],
  ["color-palette-pairings", "Color Palette Pairings"],
  ["cozy-home-moments", "Cozy Home Moments"],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const decode = (s) =>
  s
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");

async function get(url) {
  let res;
  for (let n = 0; n < 4; n++) {
    res = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow" });
    if (res.status !== 429) break;
    await sleep(20000 * (n + 1));
  }
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return { text: await res.text(), url: res.url };
}

function parseFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => {
    const body = m[1];
    const link = body.match(/<link>([^<]*)<\/link>/)?.[1]?.trim() ?? "";
    const descRaw = decode(body.match(/<description>([\s\S]*?)<\/description>/)?.[1] ?? "");
    const img = descRaw.match(/<img[^>]+src="([^"]+)"/)?.[1] ?? "";
    const text = decode(descRaw.replace(/<a [^>]*>[\s\S]*?<\/a>/g, "").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
    return { link, img, text, hash: img.match(/pinimg\.com\/[^/]+\/(([0-9a-f]{2}\/){3}[0-9a-f]+)/)?.[1] ?? "" };
  });
}

const numericId = (u) => u.match(/\/pin\/(\d{10,})\/?/)?.[1];
const cmpId = (a, b) => (a.length !== b.length ? b.length - a.length : a < b ? 1 : a > b ? -1 : 0);

function pinData(html, id) {
  const slug = (u) => u?.match(/omthreadsboutique\.store\/product\/([a-z0-9-]+)/i)?.[1];
  const idx = [...html.matchAll(new RegExp(`"id":"${id}"`, "g"))].map((m) => m.index);
  const at = idx[0] ?? 0;
  const seeAlso = html.match(/<meta[^>]*property="og:see_also"[^>]*content="([^"]*)"/)?.[1] ?? html.match(/<meta[^>]*content="([^"]*)"[^>]*property="og:see_also"/)?.[1];
  let link = slug(seeAlso);
  if (!link) {
    const before = html.slice(Math.max(0, at - 9000), at);
    const all = [...before.matchAll(/"tracked_link":"([^"]*)"/g)];
    link = slug(all.at(-1)?.[1]);
  }
  // This pin's own title: the first grid_title on its page (related pins' titles come after it).
  let title = html.match(/"grid_title":"((?:[^"\\]|\\.)+)"/)?.[1];
  if (title) title = decode(JSON.parse(`"${title}"`));
  return { link, title };
}

const existing = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];
const byId = new Map(existing.map((i) => [i.id, i]));

const profile = parseFeed((await get(`https://www.pinterest.com/${USER}/feed.rss`)).text);
const profileByHash = new Map(profile.map((p) => [p.hash, p]));
const boardsOf = new Map(); // id -> Set(board slug)
const feedPins = new Map(); // id -> feed item
for (const p of profile) {
  const id = numericId(p.link);
  if (id) feedPins.set(id, p);
}
for (const [slug] of BOARDS) {
  await sleep(1500);
  for (const it of parseFeed((await get(`https://www.pinterest.com/${USER}/${slug}.rss`)).text)) {
    let id = profileByHash.has(it.hash) ? numericId(profileByHash.get(it.hash).link) : undefined;
    if (!id) {
      try {
        await sleep(1500);
        id = numericId((await get(it.link)).url);
        if (id) feedPins.set(id, it);
      } catch {}
    }
    if (!id) { console.log(`skip (no numeric id): ${it.link}`); continue; }
    if (!boardsOf.has(id)) boardsOf.set(id, new Set());
    boardsOf.get(id).add(slug);
  }
}

let dropped = 0;
for (const [id, it] of feedPins) {
  const boards = [...(boardsOf.get(id) ?? [])];
  if (!boards.length) { console.log(`skip (on none of the 4 boards): ${id}`); continue; }
  const old = byId.get(id);
  const sentence1 = it.text.split(/(?<=[.!?])\s+/)[0];
  if (old && old.title && old.slug && old.title !== sentence1) {
    old.board = [...new Set([...old.board, ...boards])];
    continue;
  }
  await sleep(1500);
  let d;
  try {
    // Pinterest sometimes serves a page without the pin data; try again a few times for the title.
    for (let n = 0; n < 4; n++) {
      d = pinData((await get(`https://www.pinterest.com/pin/${id}/`)).text, id);
      if (d.title) break;
      await sleep(3000);
    }
  } catch (e) { console.log(`skip ${id}: ${e.message}`); continue; }
  if (old) old.title = undefined;
  console.log(`${id} | ${d.title} | ${d.link ?? "(no product link)"} | ${it.text.slice(0, 60)}`);
  if (!d.link) { dropped++; continue; }
  byId.set(id, {
    ...(old?.review ? { review: true } : {}),
    id, board: [...new Set([...(old?.board ?? []), ...boards])],
    title: d.title || sentence1,
    text: it.text,
    image: it.img.replace("/236x/", "/736x/"),
    slug: d.link,
    pinUrl: `https://www.pinterest.com/pin/${id}/`,
  });
}
const out = [...byId.values()].sort((a, b) => cmpId(a.id, b.id));
writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`\n${out.length} ideas written (${dropped} without a product link not kept)`);

// Mismatch table: pin text vs the product it links to. A human decides which get "review": true.
if (process.env.SHOP_API_URL && process.env.SHOP_API_TOKEN) {
  const res = await fetch(`${process.env.SHOP_API_URL.replace(/\/$/, "")}/api/catalog`, { headers: { Authorization: `Bearer ${process.env.SHOP_API_TOKEN}` } });
  const products = new Map((await res.json()).products.map((p) => [p.slug, p]));
  console.log("\nid | text (70) | linked product");
  for (const i of out) console.log(`${i.id}${i.review ? " [review]" : ""} | ${i.text.slice(0, 70)} | ${products.get(i.slug)?.title ?? "(not in catalog)"}`);
}
