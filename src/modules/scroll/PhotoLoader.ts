import type { FrameSet, IFrameLoader } from "@/types";

/** The second picture fades in over this stretch of the sequence. */
const FADE = { start: 0.2, end: 0.65 };

/** Stands in for the frames with one picture, or two that melt into each other. */
export class PhotoLoader implements IFrameLoader {
  private images: HTMLImageElement[] = [];
  private blend: HTMLCanvasElement | null = null;
  private count = 1;
  private drawn = -1;

  constructor(private readonly sources: string[]) {}

  async load(set: FrameSet): Promise<void> {
    this.count = set.count;
    this.images = await Promise.all(
      this.sources.map(async (src) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
      }),
    );
  }

  nearest(index: number): CanvasImageSource | null {
    const [first, second] = this.images;
    if (!first || !second) return first ?? null;
    const at = (index / (this.count - 1) - FADE.start) / (FADE.end - FADE.start);
    const mix = Math.min(1, Math.max(0, at));
    if (mix === 0) return first;
    if (mix === 1) return second;
    return this.mixed(first, second, mix);
  }

  destroy(): void {
    this.images = [];
    this.blend = null;
  }

  private mixed(first: HTMLImageElement, second: HTMLImageElement, mix: number): HTMLCanvasElement {
    if (!this.blend) {
      this.blend = document.createElement("canvas");
      this.blend.width = first.naturalWidth;
      this.blend.height = first.naturalHeight;
      this.drawn = -1;
    }
    const { blend } = this;
    const context = blend.getContext("2d");
    if (context && this.drawn !== mix) {
      context.clearRect(0, 0, blend.width, blend.height);
      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 1 - mix;
      context.drawImage(first, 0, 0, blend.width, blend.height);
      // Added, not covered, so she never turns see-through half way.
      context.globalCompositeOperation = "lighter";
      context.globalAlpha = mix;
      context.drawImage(second, 0, 0, blend.width, blend.height);
      this.drawn = mix;
    }
    return blend;
  }
}
