"use client";

import { useState } from "react";

/**
 * The hero film. It stays invisible until it can actually play, then fades in over the
 * section's dark ground. The old code handed the browser the separate hero photo as the
 * video's "poster", so that photo flashed for a moment on every load before the film
 * replaced it. No poster is set now, so a wrong photo can never appear.
 */
export function HeroVideo({ src }: { src: string }) {
  const [ready, setReady] = useState(false);
  return (
    <video
      className={`h-full w-full object-cover transition-opacity duration-700 ease-out motion-reduce:transition-none ${
        ready ? "opacity-100" : "opacity-0"
      }`}
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      onCanPlay={() => setReady(true)}
    />
  );
}
