import type {
  FrameSet, HeroLook, IFrameLoader, IHeroStage, IScrollTimeline, PointerState, Unsubscribe,
} from "@/types";
import type { CameraScore } from "./CameraScore";
import { clamp, follow } from "./math";
import type { PointerTracker } from "./PointerTracker";
import type { StagePainter } from "./StagePainter";

const ENTRANCE_MS = 1500;
const SETTLED = 0.0002;

type Listener = (progress: number) => void;

export interface HeroStageParts {
  loader: IFrameLoader;
  timeline: IScrollTimeline;
  score: CameraScore;
  painter: StagePainter;
  pointer: PointerTracker;
}

/** Brings scroll, pointer and pictures together. Draws only while something moves. */
export class HeroStage implements IHeroStage {
  private readonly listeners = new Set<Listener>();
  private readonly pointer: PointerState = { x: 0.5, y: 0.5, energy: 0 };
  private progress = 0;
  private started: number | null = null;
  private lastTime: number | null = null;
  private request: number | null = null;
  private stopTimeline: Unsubscribe | null = null;

  constructor(
    private readonly frames: FrameSet,
    private readonly parts: HeroStageParts,
  ) {}

  async start(): Promise<void> {
    await this.parts.loader.load(this.frames);
    this.stopTimeline = this.parts.timeline.onProgress((progress) => {
      this.progress = progress;
      for (const listener of this.listeners) listener(progress);
      this.wake();
    });
  }

  onProgress(listener: Listener): Unsubscribe {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  dress(look: HeroLook): void {
    this.parts.painter.dress(look);
    this.wake();
  }

  /** Asks for one more drawing; it keeps going until everything has settled. */
  wake = (): void => {
    this.request ??= requestAnimationFrame(this.tick);
  };

  destroy(): void {
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.request = null;
    this.stopTimeline?.();
    this.listeners.clear();
    const { loader, timeline, painter, pointer } = this.parts;
    for (const part of [timeline, pointer, painter, loader]) part.destroy();
  }

  private readonly tick = (time: number): void => {
    this.request = null;
    this.started ??= time;
    const elapsed = this.lastTime === null ? 16 : Math.min(64, time - this.lastTime);
    this.lastTime = time;
    const entrance = clamp((time - this.started) / ENTRANCE_MS);
    const moving = this.followPointer(elapsed);

    this.parts.painter.paint({
      state: this.parts.score.at(this.progress),
      pointer: this.pointer,
      entrance,
    });
    if (moving || entrance < 1) this.wake();
    else this.lastTime = null;
  };

  private followPointer(elapsed: number): boolean {
    const { pointer } = this;
    const { target } = this.parts.pointer;
    const before = { ...pointer };
    pointer.x = follow(pointer.x, target.x, elapsed, 80);
    pointer.y = follow(pointer.y, target.y, elapsed, 80);
    pointer.energy = follow(pointer.energy, target.energy, elapsed, 130);
    return (["x", "y", "energy"] as const).some(
      (key) => Math.abs(pointer[key] - before[key]) > SETTLED,
    );
  }
}
