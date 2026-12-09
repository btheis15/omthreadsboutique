"use client";

import { useEffect, useState } from "react";

/**
 * A soft color taken from a product photo, used to wash the background
 * behind that product (product page hero, product cards).
 *
 * The result is a muted `hsl()` string. It is never used as-is for a large
 * area: CSS mixes it into ivory (see `--tint` and `.tint-wash` in globals.css),
 * so the site keeps its own palette and text stays readable.
 */

const cache = new Map<string, string | null>();
const pending = new Map<string, Promise<string | null>>();

/** Admin photos come in fixed widths; a small one is plenty for an average color. */
function smallSrc(src: string): string {
  const m = /^\/media\/([0-9a-f-]{36})\/(\d+)\.webp$/.exec(src);
  if (m && Number(m[2]) > 320) return `/media/${m[1]}/320.webp`;
  return src;
}

function toHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

/**
 * Weighted average of the photo's colorful pixels. Near-white, near-black and
 * gray pixels (walls, backdrops) count little and only the middle of the
 * photo is read, so a red shawl on a white sofa reads as red. Saturation and lightness are clamped so every
 * product gives a gentle, readable wash.
 */
function averageTint(img: HTMLImageElement): string | null {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  // The middle of the photo: the piece is usually there, the room (floor, walls) around it.
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  ctx.drawImage(img, w * 0.2, h * 0.2, w * 0.6, h * 0.6, 0, 0, size, size);
  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, size, size).data;
  } catch {
    return null; // cross-origin photo without CORS
  }
  let x = 0;
  let y = 0;
  let sTotal = 0;
  let lTotal = 0;
  let wTotal = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [h, s, l] = toHsl(data[i], data[i + 1], data[i + 2]);
    const w = s * (1 - Math.abs(l - 0.5) * 1.6) + 0.02;
    if (w <= 0) continue;
    const rad = (h * Math.PI) / 180;
    x += Math.cos(rad) * w;
    y += Math.sin(rad) * w;
    sTotal += s * w;
    lTotal += l * w;
    wTotal += w;
  }
  if (!wTotal) return null;
  const hue = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const sat = Math.min(0.42, Math.max(0.12, sTotal / wTotal));
  const light = Math.min(0.62, Math.max(0.38, lTotal / wTotal));
  return `hsl(${hue.toFixed(0)} ${(sat * 100).toFixed(0)}% ${(light * 100).toFixed(0)}%)`;
}

/** The tint for one photo URL, computed once per page load and cached. */
export function sampleTint(src: string): Promise<string | null> {
  if (cache.has(src)) return Promise.resolve(cache.get(src)!);
  const existing = pending.get(src);
  if (existing) return existing;
  const p = new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(averageTint(img));
    img.onerror = () => resolve(null);
    img.src = smallSrc(src);
  }).then((tint) => {
    cache.set(src, tint);
    pending.delete(src);
    return tint;
  });
  pending.set(src, p);
  return p;
}

/** React hook: the tint for `src` (null until ready, or when it can't be read). */
export function useImageTint(src: string | undefined | null): string | null {
  const [tint, setTint] = useState<string | null>(() => (src ? (cache.get(src) ?? null) : null));
  useEffect(() => {
    if (!src) return;
    let live = true;
    sampleTint(src).then((t) => {
      if (live) setTint(t);
    });
    return () => {
      live = false;
    };
  }, [src]);
  return tint;
}
