import type { FrameSet } from "@/types";

/** Reduced motion, or a screen too short to hold the stage. Mirrored in hero.module.css. */
export const STILL = "(prefers-reduced-motion: reduce), (max-height: 26rem)";

/** From here up the portrait is large enough to need the desktop frames. */
export const LARGE_FRAMES = "(min-width: 40rem)";

export const frameUrl = (set: FrameSet, number: number) =>
  set.pattern.replace("{n}", String(number).padStart(3, "0"));

/** Phones and upright tablets: the name on top, her below. Mirrored in hero.module.css. */
export const UPRIGHT = "(max-aspect-ratio: 4/5)";
