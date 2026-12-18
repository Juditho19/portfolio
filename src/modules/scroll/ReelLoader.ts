import { openReel } from "@/modules/storage/reel";
import type { FrameSet, IFrameLoader } from "@/types";

/**
 * Plays frames that were uploaded as reels. The first file holds a few frames
 * from the whole sequence, so there is something to show while the rest arrives.
 */
export class ReelLoader implements IFrameLoader {
  private frames: (HTMLImageElement | null)[] = [];
  private readonly urls: string[] = [];
  private readonly stop = new AbortController();

  constructor(
    private readonly parts: string[],
    private readonly onFrameLoaded: () => void = () => {},
  ) {}

  async load(set: FrameSet): Promise<void> {
    this.frames = new Array<HTMLImageElement | null>(set.count).fill(null);
    const [first, ...rest] = this.parts;
    await this.download(first);
    for (const part of rest) this.download(part).catch(() => undefined);
  }

  nearest(index: number): CanvasImageSource | null {
    for (let distance = 0; distance < this.frames.length; distance += 1) {
      const frame = this.frames[index - distance] ?? this.frames[index + distance];
      if (frame) return frame;
    }
    return null;
  }

  destroy(): void {
    this.stop.abort();
    for (const url of this.urls) URL.revokeObjectURL(url);
    this.frames = [];
  }

  private async download(part: string): Promise<void> {
    const answer = await fetch(part, { signal: this.stop.signal });
    if (!answer.ok) throw new Error("A part of the moving picture is missing");
    const frames = openReel(new Uint8Array(await answer.arrayBuffer()));
    await Promise.all(
      frames.map(async ({ index, bytes }) => {
        if (this.stop.signal.aborted || index >= this.frames.length) return;
        const url = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
        this.urls.push(url);
        const image = new Image();
        image.src = url;
        await image.decode();
        if (this.stop.signal.aborted) return;
        this.frames[index] = image;
        this.onFrameLoaded();
      }),
    );
  }
}
