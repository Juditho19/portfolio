import { FrameLoader, ScrollTimeline } from "@/modules/scroll";
import type { CreateHeroStage } from "@/types";
import { CameraScore, TALL, WIDE } from "./CameraScore";
import { HeroStage } from "./HeroStage";
import { PointerTracker } from "./PointerTracker";
import { StagePainter } from "./StagePainter";

export { SmileWave } from "./SmileWave";

/** The only place where the parts of the hero are put together. */
export const createHeroStage: CreateHeroStage = ({ canvas, track, frames, look }) => {
  const tall = canvas.clientWidth / canvas.clientHeight < 0.8;
  const redraw = () => stage.wake();
  const loader = new FrameLoader(redraw);
  const stage: HeroStage = new HeroStage(frames, {
    loader,
    timeline: new ScrollTimeline(track),
    score: new CameraScore(tall ? TALL : WIDE),
    painter: new StagePainter(canvas, loader, frames.count, look, redraw),
    // The whole stage listens, so the name keeps moving under the text and buttons.
    pointer: new PointerTracker(canvas.parentElement ?? canvas, redraw),
  });
  return stage;
};
