// Pure helpers for the chat widget: validating what the server sends, grouping bubbles, and dates.

export type ChatProduct = { slug: string; title: string; price: number; compareAtPrice?: number; image?: { url: string; alt: string } };
export type Msg = {
  id: number;
  from: "shopper" | "owner" | "system";
  text: string;
  at?: string;
  kind?: "text" | "product";
  product?: ChatProduct;
};

const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/;

/** Product photos come from this site's own /media/ path (or Sanity's CDN); anything else is dropped. */
function safeImageUrl(u: unknown): string {
  if (typeof u !== "string") return "";
  if (/^\/media\/[^\s"'<>]+$/.test(u) && !u.includes("..")) return u;
  if (/^https:\/\/cdn\.sanity\.io\/images\/[^\s"'<>]+$/.test(u)) return u;
  return "";
}

/** Turns one raw message from the server into a safe Msg, or null if it isn't usable. Missing fields are fine. */
export function normalizeMsg(raw: unknown): Msg | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = Number(r.id);
  if (!Number.isFinite(id) || id <= 0) return null;
  const from = r.from === "shopper" || r.from === "owner" || r.from === "system" ? r.from : null;
  if (!from) return null;
  const text = typeof r.text === "string" ? r.text.slice(0, 4000) : "";
  const at = typeof r.at === "string" ? r.at : undefined;
  const msg: Msg = { id, from, text, at };
  if (r.kind === "product" && r.product && typeof r.product === "object") {
    const p = r.product as Record<string, unknown>;
    const price = Number(p.price);
    if (typeof p.slug === "string" && SLUG.test(p.slug) && typeof p.title === "string" && Number.isFinite(price)) {
      const compare = Number(p.compareAtPrice);
      const img = p.image && typeof p.image === "object" ? (p.image as Record<string, unknown>) : null;
      const url = img ? safeImageUrl(img.url) : "";
      msg.kind = "product";
      msg.product = {
        slug: p.slug,
        title: p.title.slice(0, 200),
        price,
        ...(Number.isFinite(compare) && compare > price && { compareAtPrice: compare }),
        ...(url && { image: { url, alt: typeof img?.alt === "string" ? img.alt.slice(0, 200) : p.title.slice(0, 200) } }),
      };
    } else if (!text) return null;
  }
  return msg;
}

/** Server times are ISO strings or SQLite "YYYY-MM-DD HH:MM:SS" in UTC. Returns ms, or NaN. */
export function parseAt(at?: string): number {
  if (!at) return NaN;
  const s = /^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(at) ? `${at.replace(" ", "T")}Z` : at;
  return Date.parse(s);
}

export const timeLabel = (ms: number) => (Number.isNaN(ms) ? "" : new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));

const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export function dayLabel(ms: number, now = Date.now()): string {
  if (dayKey(ms) === dayKey(now)) return "Today";
  if (dayKey(ms) === dayKey(now - 86_400_000)) return "Yesterday";
  const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
  return new Date(ms).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", ...(sameYear ? {} : { year: "numeric" }) });
}

export type Row =
  | { kind: "day"; key: string; label: string }
  | { kind: "system"; key: string; msg: Msg }
  | { kind: "group"; key: string; from: "shopper" | "owner"; msgs: Msg[]; time: string };

const GROUP_GAP = 5 * 60_000;

/** Bubbles from the same person within five minutes form a group; a new day gets a separator. */
export function buildRows(msgs: Msg[], now = Date.now()): Row[] {
  const rows: Row[] = [];
  let lastMs = NaN;
  let cur: Extract<Row, { kind: "group" }> | null = null;
  for (const m of msgs) {
    const ms = parseAt(m.at);
    if (!Number.isNaN(ms) && (Number.isNaN(lastMs) || dayKey(ms) !== dayKey(lastMs))) {
      rows.push({ kind: "day", key: `d${m.id}`, label: dayLabel(ms, now) });
      cur = null;
    }
    if (m.from === "system") {
      rows.push({ kind: "system", key: `s${m.id}`, msg: m });
      cur = null;
    } else {
      const gap = Number.isNaN(ms) || Number.isNaN(lastMs) ? 0 : ms - lastMs;
      if (cur && cur.from === m.from && gap < GROUP_GAP) {
        cur.msgs.push(m);
      } else {
        cur = { kind: "group", key: `g${m.id}`, from: m.from, msgs: [m], time: "" };
        rows.push(cur);
      }
      cur.time = timeLabel(ms);
    }
    if (!Number.isNaN(ms)) lastMs = ms;
  }
  return rows;
}

const URL_RE = /(https?:\/\/[^\s<>"']+|www\.[^\s<>"']+)/g;

/** Splits text into plain and link parts. Rendering the parts as React text keeps everything escaped. */
export function splitLinks(text: string): { text: string; href?: string }[] {
  const out: { text: string; href?: string }[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    let url = m[0];
    const start = m.index ?? 0;
    const trail = url.match(/[.,;:!?)\]]+$/)?.[0] ?? "";
    if (trail) url = url.slice(0, -trail.length);
    if (!url) continue;
    if (start > last) out.push({ text: text.slice(last, start) });
    out.push({ text: url, href: /^https?:\/\//i.test(url) ? url : `https://${url}` });
    last = start + url.length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
