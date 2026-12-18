import type { Destroyable, Unsubscribe } from "./common";

export interface FrameSet {
  count: number;
  width: number;
  height: number;
  /** URL with {n} for the 3-digit, 1-based frame number: /frames/desktop/{n}.webp */
  pattern: string;
}

/** Shape of public/frames/manifest.json */
export interface FrameManifest {
  desktop: FrameSet;
  mobile: FrameSet;
}

export interface IFrameLoader extends Destroyable {
  /** Resolves when the key frames are ready; the rest keep loading. */
  load(set: FrameSet): Promise<void>;
  /** Zero-based. Returns the nearest loaded frame, or null if none is loaded. */
  nearest(index: number): CanvasImageSource | null;
}

export interface IScrollTimeline extends Destroyable {
  /** Progress runs from 0 to 1 across the pinned hero. */
  onProgress(listener: (progress: number) => void): Unsubscribe;
}
