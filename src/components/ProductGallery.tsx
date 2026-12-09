"use client";

import { useEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { isAiImage, isRealImage, orderImages } from "@/lib/photos";
import type { ProductImage as Img } from "@/lib/types";
import { SELECT_VARIANT_EVENT, SHOW_IMAGE_EVENT } from "@/lib/variants";
import { CloseIcon } from "./icons";
import { LiveMotion } from "./LiveMotion";
import { ProductImage } from "./ProductImage";

type Clip = { url: string; poster?: string; color?: string };
type Slide = { kind: "image"; image: Img } | { kind: "video"; url: string; poster?: string };

/**
 * Swipeable on phones (native scroll-snap), thumbnails on desktop, tap to open
 * a full-screen viewer with pinch-to-zoom. The first photo morphs in from the
 * product card via a shared view transition.
 */
export function ProductGallery({
  images: allImages,
  title,
  videos: allVideos = [],
  initialValues = [],
  vtName,
}: {
  images: Img[];
  title: string;
  videos?: Clip[];
  /** The option values picked when the page opens (the default color) */
  initialValues?: string[];
  vtName: string;
}) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const lastGlide = useRef(0);
  const firstList = useRef(true);
  // A new photo eases in (short slide + fade) instead of snapping. No movement for reduced motion.
  const glide = () => {
    const el = track.current;
    const now = Date.now();
    if (!el || now - lastGlide.current < 150) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lastGlide.current = now;
    el.animate(
      [
        { opacity: 0.25, transform: "translateX(20px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  };

  // Photos and videos are shown separately: a Photos / Videos switch appears when a piece has both.
  const [view, setView] = useState<"photos" | "videos">("photos");
  // A video made for one color shows only while that color is picked; the others show for every color.
  const [picked, setPicked] = useState<string[]>(initialValues);
  useEffect(() => {
    const onPick = (e: Event) => {
      setPicked((e as CustomEvent<{ values: string[] }>).detail?.values ?? []);
      // Another color's videos start from the first one.
      if (view === "videos") requestAnimationFrame(() => track.current?.scrollTo({ left: 0 }));
    };
    window.addEventListener(SELECT_VARIANT_EVENT, onPick);
    return () => window.removeEventListener(SELECT_VARIANT_EVENT, onPick);
  }, [view]);
  const videos = allVideos.filter((v) => !v.color || picked.includes(v.color));
  // Photos work the same way: one made for a color shows only while that color is picked. If that would leave none, show them all.
  const images = useMemo(() => {
    const some = allImages.filter((img) => !img.color || picked.includes(img.color));
    // Real photos always come first; AI pictures follow, labeled.
    return orderImages(some.length ? some : allImages, picked);
  }, [allImages, picked]);
  const imagesKey = images.map((img) => img.url ?? "").join("|");
  // The photo an option asked for may only appear once the color's filter has applied, so it is kept briefly.
  const pendingUrl = useRef<string | null>(null);
  const pendingSlide = useRef(0);
  const showVideos = view === "videos" && videos.length > 0;
  const slides: Slide[] = showVideos
    ? videos.map((v): Slide => ({ kind: "video", url: v.url, poster: v.poster }))
    : (images.length ? images : [{ alt: title }]).map((image) => ({ kind: "image", image }));

  // Switching sets the gallery back to its first slide (or the photo an option asked for).
  useEffect(() => {
    const to = pendingSlide.current;
    pendingSlide.current = 0;
    track.current?.scrollTo({ left: to * (track.current?.clientWidth ?? 0) });
    setActive(to);
  }, [view]);
  const switchTo = (v: "photos" | "videos") => {
    track.current?.querySelectorAll("video").forEach((el) => el.pause());
    setView(v);
  };

  const goTo = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  // Picking an option (e.g. a colour) with its own photo shows that photo.
  const showImage = (url: string | null | undefined, jump = false) => {
    let i = images.findIndex((img) => img.url === url);
    // An option's picture that is AI-made: when real photos exist the gallery opens on the first real one instead (the AI one stays a swipe away).
    if (i >= 0 && isAiImage(images[i])) {
      const real = images.findIndex(isRealImage);
      if (real >= 0) i = real;
    }
    const el = track.current;
    if (i < 0 || !el) return false;
    if (jump && i !== active) glide();
    // Looking at the videos: go back to the photos, then to that photo.
    if (view === "videos") {
      pendingSlide.current = i;
      switchTo("photos");
    } else el.scrollTo({ left: i * el.clientWidth, behavior: jump ? "auto" : "smooth" });
    return true;
  };
  useEffect(() => {
    const onShow = (e: Event) => {
      const url = (e as CustomEvent<{ url: string }>).detail?.url;
      pendingUrl.current = url;
      setTimeout(() => {
        if (pendingUrl.current === url) pendingUrl.current = null;
      }, 400);
      showImage(url, true);
    };
    window.addEventListener(SHOW_IMAGE_EVENT, onShow);
    return () => window.removeEventListener(SHOW_IMAGE_EVENT, onShow);
  });
  // The photo list changed (another color picked): go to the photo that was asked for, else the first.
  useEffect(() => {
    const url = pendingUrl.current;
    if (url && showImage(url, true)) return;
    if (view === "photos") {
      if (!firstList.current) glide();
      track.current?.scrollTo({ left: 0 });
    }
    firstList.current = false;
    setActive(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imagesKey]);

  useEffect(() => {
    if (zoom === null) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(null);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [zoom]);

  const zoomImages = slides.filter((s): s is Extract<Slide, { kind: "image" }> => s.kind === "image");

  return (
    // On desktop the photo stays in view while the (much taller) info column scrolls. Its height is capped to the
    // viewport (4:5, so width = 0.8 x height) so photo + thumbnails always fit under the sticky header.
    <div className="md:sticky md:top-24 md:mx-auto md:w-full md:max-w-[calc((100svh-15rem)*0.8)] md:self-start">
      <div className="relative">
        {videos.length > 0 && (
          <div className="mb-3 flex gap-2 px-4 md:px-0" role="tablist" aria-label="Photos and videos">
            {(["photos", "videos"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => switchTo(v)}
                className={`rounded-full border px-4 py-1.5 text-sm transition ${
                  view === v ? "border-ink bg-ink text-ivory" : "border-ink/25 text-ink/70 hover:border-ink"
                }`}
              >
                {v === "photos" ? `Photos (${images.length})` : `Videos (${videos.length})`}
              </button>
            ))}
          </div>
        )}
        <div
          ref={track}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto md:rounded-lg"
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / el.clientWidth);
            if (i !== active) {
              // A video that is swiped away stops playing.
              el.querySelectorAll("video").forEach((v) => v.pause());
              setActive(i);
            }
          }}
          aria-roledescription="carousel"
          aria-label={showVideos ? `${title} videos` : `${title} photos`}
        >
          {slides.map((s, i) => {
            const inner =
              s.kind === "video" ? (
                <video
                  className="absolute inset-0 h-full w-full bg-ink object-contain"
                  src={s.url}
                  poster={s.poster ?? images[0]?.url}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={`${title} video`}
                />
              ) : (
                <>
                  <button
                    type="button"
                    className="absolute inset-0 cursor-zoom-in"
                    onClick={() => setZoom(zoomImages.indexOf(s))}
                    aria-label={`Enlarge photo ${i + 1}`}
                  >
                    <ProductImage image={s.image} preload={i === 0} sizes="(min-width: 768px) 50vw, 100vw" className="max-md:!object-contain" />
                  </button>
                  {isAiImage(s.image) && <AiBadge image={s.image} className="absolute bottom-3 left-3" />}
                  {s.image.live && <LiveMotion src={s.image.live} className="pointer-events-none [&_button]:pointer-events-auto" />}
                </>
              );
            const slide = (
              <div
                className="relative aspect-[4/5] max-h-[32svh] w-full shrink-0 snap-center overflow-hidden bg-sand md:max-h-none"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${slides.length}`}
              >
                {inner}
              </div>
            );
            return i === 0 && !showVideos ? (
              <ViewTransition key={i} name={vtName} share="morph" default="none">
                {slide}
              </ViewTransition>
            ) : (
              <div key={i} className="w-full shrink-0">
                {slide}
              </div>
            );
          })}
        </div>
        {slides.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Show slide ${i + 1}`}
                aria-current={i === active}
                onClick={() => goTo(i)}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === active ? "w-6 bg-ivory" : "w-1.5 bg-ivory/60"} shadow`}
              />
            ))}
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <div className="no-scrollbar mt-3 hidden gap-2 overflow-x-auto p-1 md:flex">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === active}
              className={`relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-md bg-sand ring-offset-2 ring-offset-ivory transition-[transform,opacity,box-shadow] duration-300 ease-[var(--ease-spring)] active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 ${
                i === active ? "scale-105 ring-1 ring-ink motion-reduce:scale-100" : "opacity-70 hover:opacity-100"
              }`}
            >
              {s.kind === "image" || !s.poster ? (
                <ProductImage image={s.kind === "image" ? s.image : images[0]} sizes="64px" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.poster} alt="" className="absolute inset-0 size-full object-cover" loading="lazy" />
              )}
              {s.kind === "image" && isAiImage(s.image) && (
                <span className="absolute bottom-1 left-1 grid size-5 place-items-center rounded-full bg-ink/70 text-[0.7rem] leading-none text-ivory" aria-label="AI picture" role="img">
                  ✦
                </span>
              )}
              {s.kind === "video" && (
                <span className="absolute inset-0 grid place-items-center bg-ink/30 text-lg text-ivory" aria-hidden="true">
                  ▶
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {zoom !== null && (
        <div role="dialog" aria-modal="true" aria-label={`${title}, enlarged`} className="fixed inset-0 z-[60] bg-ink/95">
          <button
            type="button"
            onClick={() => setZoom(null)}
            className="absolute top-3 right-3 z-10 grid size-12 place-items-center rounded-full bg-ivory/10 text-ivory backdrop-blur"
            aria-label="Close"
          >
            <CloseIcon />
          </button>
          <div className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto" style={{ touchAction: "pan-x pinch-zoom" }}>
            {zoomImages.map((s, i) => (
              <div
                key={i}
                ref={(el) => {
                  if (el && i === zoom) el.scrollIntoView({ inline: "center" });
                }}
                className="animate-rise relative h-full w-full shrink-0 snap-center"
              >
                <ProductImage image={s.image} sizes="100vw" className="!object-contain" />
                {isAiImage(s.image) && <AiBadge image={s.image} className="absolute top-4 left-4" />}
              </div>
            ))}
          </div>
          <p className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-sm text-ivory/70">
            Pinch to zoom · swipe for more
          </p>
        </div>
      )}
    </div>
  );
}


/** The label on every AI picture: calm, readable, in a corner so the piece stays clear. */
function AiBadge({ image, className = "" }: { image: Img; className?: string }) {
  return (
    <span
      className={`pointer-events-none rounded-full bg-ink/80 px-3 py-1 text-[0.8125rem] leading-tight font-medium text-ivory shadow backdrop-blur-sm ${className}`}
      data-testid="ai-badge"
      title={image.source === "ai_edited" ? "A real photo of this piece, edited with AI" : "AI-generated image, not a photo of this exact piece"}
    >
      ✦ {image.source === "ai_edited" ? "AI Edited" : "AI Generated"}
    </span>
  );
}
