import { useEffect, useRef, useState, type RefObject } from "react";
import { createHeroStage } from "@/modules/stage";
import type { FrameManifest, HeroLook, HeroReel, IHeroStage } from "@/types";
import { LARGE_FRAMES, STILL, UPRIGHT } from "./media";

/** The last stretch of the scroll, where the stage folds into a card. */
const FOLD_FROM = 0.86;
/** From here she stands where the panel's text was. */
const PANEL_LEAVES = 0.2;

/** Runs the stage while motion is welcome. Reports whether the panel's text has left. */
export function useHeroStage(
  track: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  spot: RefObject<HTMLElement | null>,
  photos: string[],
  reel: HeroReel | null,
  frames: FrameManifest,
  look: HeroLook,
) {
  const [playing, setPlaying] = useState(false);
  const [panelGone, setPanelGone] = useState(false);
  const running = useRef<IHeroStage | null>(null);
  const latest = useRef(look);

  /** A new look is put on while the stage runs, so editing never restarts it. */
  useEffect(() => {
    latest.current = look;
    running.current?.dress(look);
  }, [look]);

  useEffect(() => {
    const still = window.matchMedia(STILL);
    const upright = window.matchMedia(UPRIGHT);
    const large = window.matchMedia(LARGE_FRAMES);
    const media = [still, upright, large];
    let stage: IHeroStage | null = null;

    const restart = () => {
      stage?.destroy();
      stage = null;
      running.current = null;
      setPlaying(false);
      setPanelGone(false);
      const root = track.current;
      root?.style.removeProperty("--fold");
      if (still.matches || !root || !canvas.current) return;
      const size = large.matches ? "desktop" : "mobile";
      const own = reel?.[large.matches ? "large" : "small"];
      const current = createHeroStage({
        canvas: canvas.current,
        track: root,
        frames: own ? { ...frames[size], count: own.count } : frames[size],
        photos,
        reel: own?.parts ?? [],
        spot: spot.current,
        look: latest.current,
      });
      stage = current;
      running.current = current;
      current.onProgress((progress) => {
        const fold = Math.max(0, (progress - FOLD_FROM) / (1 - FOLD_FROM));
        root.style.setProperty("--fold", fold.toFixed(3));
        setPanelGone(!upright.matches && progress > PANEL_LEAVES);
      });
      current
        .start()
        .then(() => {
          if (stage === current) setPlaying(true);
        })
        // The still opening stays in place if no picture can be loaded.
        .catch(() => undefined);
    };

    restart();
    for (const query of media) query.addEventListener("change", restart);
    return () => {
      for (const query of media) query.removeEventListener("change", restart);
      stage?.destroy();
      running.current = null;
    };
  }, [track, canvas, spot, photos, reel, frames]);

  return { playing, panelGone };
}
