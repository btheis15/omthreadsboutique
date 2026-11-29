import { NextResponse } from "next/server";
import { catalogSource, shopperIp } from "@/lib/catalog";

const API_URL = (process.env.SHOP_API_URL ?? "").replace(/\/$/, "");

export const UNAVAILABLE = () => NextResponse.json({ unavailable: true }, { status: 503, headers: { "Cache-Control": "no-store" } });
export const bad = (error: string) => NextResponse.json({ error }, { status: 400, headers: { "Cache-Control": "no-store" } });

export const UUID = /^[0-9a-fA-F-]{16,64}$/;
export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Calls the shop admin's /api/chat/* routes with the site token. Any failure or 5xx means "chat is resting". */
export async function chatApi(path: string, req: Request, init: { method?: string; body?: unknown } = {}) {
  if (catalogSource !== "shop") return UNAVAILABLE();
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bearer ${process.env.SHOP_API_TOKEN ?? ""}`,
        ...(shopperIp(req.headers) ? { "X-Shopper-IP": shopperIp(req.headers)! } : {}),
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    if (res.status >= 500) return UNAVAILABLE();
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return UNAVAILABLE();
  }
}
