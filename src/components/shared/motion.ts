import { useEffect, type RefObject } from "react";
import type { Destroyable } from "@/types";

export const REDUCED = "(prefers-reduced-motion: reduce)";

/** Runs a motion class while the visitor welcomes motion, and cleans up after it. */
export function useMotion(
  ref: RefObject<HTMLElement | null>,
  create: (element: HTMLElement) => Destroyable,
) {
  useEffect(() => {
    const calm = window.matchMedia(REDUCED);
    let part: Destroyable | null = null;
    const restart = () => {
      part?.destroy();
      part = calm.matches || !ref.current ? null : create(ref.current);
    };
    restart();
    calm.addEventListener("change", restart);
    return () => {
      calm.removeEventListener("change", restart);
      part?.destroy();
    };
    // create must be defined outside the component, so it never changes.
  }, [ref, create]);
}
