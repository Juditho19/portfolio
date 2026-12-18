import { FrameLoader, PhotoLoader, ReelLoader, ScrollTimeline } from "@/modules/scroll";
import type { CreateHeroStage } from "@/types";
import { CameraScore, TALL, WIDE } from "./CameraScore";
import { HeroStage } from "./HeroStage";
import { PointerTracker } from "./PointerTracker";
import { StagePainter } from "./StagePainter";

export { LivingWord } from "./LivingWord";
export { SmileWave } from "./SmileWave";

/** The only place where the parts of the hero are put together. */
export const createHeroStage: CreateHeroStage = ({ canvas, track, frames, photos, reel, spot, look }) => {
  const tall = canvas.clientWidth / canvas.clientHeight < 0.8;
  const redraw = () => stage.wake();
  const loader = reel.length
    ? new ReelLoader(reel, redraw)
    : photos.length
      ? new PhotoLoader(photos)
      : new FrameLoader(redraw);
  const stage: HeroStage = new HeroStage(frames, {
    loader,
    timeline: new ScrollTimeline(track),
    score: new CameraScore(tall ? TALL : WIDE),
    painter: new StagePainter(canvas, loader, frames.count, look, spot, redraw),
    // The whole stage listens, so the name keeps moving under the text and buttons.
    pointer: new PointerTracker(canvas.parentElement ?? canvas, redraw),
  });
  return stage;
};
