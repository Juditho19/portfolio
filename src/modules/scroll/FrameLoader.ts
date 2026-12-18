import type { FrameSet, IFrameLoader } from "@/types";

const PARALLEL_DOWNLOADS = 6;
const KEY_FRAME_STEP = 16;

/**
 * Downloads the sequence coarse to fine: every 16th frame and the last one
 * first, then the gaps. A fast scroll therefore always has something close by.
 */
export class FrameLoader implements IFrameLoader {
  private frames: (HTMLImageElement | null)[] = [];
  private readonly pending = new Set<HTMLImageElement>();
  private destroyed = false;

  constructor(private readonly onFrameLoaded: () => void = () => {}) {}

  async load(set: FrameSet): Promise<void> {
    this.frames = new Array<HTMLImageElement | null>(set.count).fill(null);
    const { key, rest } = this.order(set.count);

    await this.download(set, key);
    if (this.destroyed) return;
    if (!this.frames.some(Boolean)) {
      throw new Error("No hero frame could be loaded");
    }
    void this.download(set, rest);
  }

  nearest(index: number): CanvasImageSource | null {
    for (let distance = 0; distance < this.frames.length; distance += 1) {
      const frame = this.frames[index - distance] ?? this.frames[index + distance];
      if (frame) return frame;
    }
    return null;
  }

  destroy(): void {
    this.destroyed = true;
    for (const image of this.pending) image.removeAttribute("src");
    this.pending.clear();
    this.frames = [];
  }

  private order(count: number): { key: number[]; rest: number[] } {
    const key = new Set<number>();
    for (let i = 0; i < count; i += KEY_FRAME_STEP) key.add(i);
    if (count > 0) key.add(count - 1);

    const rest = new Set<number>();
    for (let step = KEY_FRAME_STEP / 2; step >= 1; step /= 2) {
      for (let i = 0; i < count; i += step) if (!key.has(i)) rest.add(i);
    }
    return { key: [...key], rest: [...rest] };
  }

  private async download(set: FrameSet, indexes: number[]): Promise<void> {
    const queue = [...indexes];
    const worker = async () => {
      for (
        let index = queue.shift();
        index !== undefined && !this.destroyed;
        index = queue.shift()
      ) {
        await this.fetchFrame(set, index);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL_DOWNLOADS }, worker));
  }

  /** Never rejects: a missing frame is simply covered by its neighbor. */
  private fetchFrame(set: FrameSet, index: number): Promise<void> {
    return new Promise((resolve) => {
      const image = new Image();
      const finish = (loaded: boolean) => {
        this.pending.delete(image);
        if (loaded && !this.destroyed) {
          this.frames[index] = image;
          this.onFrameLoaded();
        }
        resolve();
      };
      this.pending.add(image);
      image.decoding = "async";
      image.onload = () => finish(true);
      image.onerror = () => finish(false);
      image.src = set.pattern.replace("{n}", String(index + 1).padStart(3, "0"));
    });
  }
}
