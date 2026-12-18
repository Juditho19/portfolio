"use client";

import { useEffect, useRef } from "react";
import manifest from "../../../public/frames/manifest.json";
import { FrameLoader, ViewProgress } from "@/modules/scroll";
import { SmileWave } from "@/modules/stage";
import type { Swatch } from "@/types";
import { REDUCED } from "./motion";

interface SmileCanvasProps {
  swatches: Swatch[];
  label: string;
  className?: string;
  /** Use the larger frames where she is shown big. */
  size?: "desktop" | "mobile";
}

/** Portraits that smile under the pointer, or as the page scrolls on a touch screen. */
export function SmileCanvas({ swatches, label, className, size = "mobile" }: SmileCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const frames = manifest[size];
    const loader = new FrameLoader(() => wave.wake());
    const wave: SmileWave = new SmileWave(canvas, loader, frames, swatches);
    let scroll: ViewProgress | null = null;

    /** Pictures are fetched only once the canvas is close. */
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        loader.load(frames).then(() => wave.wake()).catch(() => undefined);
        const passive = window.matchMedia("(hover: none)").matches;
        if (passive && !window.matchMedia(REDUCED).matches) {
          scroll = new ViewProgress(canvas, "pass", (p) => wave.sweep((p - 0.25) * 2));
        }
      },
      { rootMargin: "100%" },
    );
    near.observe(canvas);
    return () => {
      near.disconnect();
      scroll?.destroy();
      wave.destroy();
    };
  }, [swatches, size]);

  return <canvas ref={ref} role="img" aria-label={label} className={className} />;
}
