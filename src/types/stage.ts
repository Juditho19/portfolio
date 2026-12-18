import type { Destroyable, Unsubscribe } from "./common";
import type { FrameSet } from "./frames";

/** A ground and the letters that stand on it. Hex colors. */
export interface Swatch {
  ground: string;
  ink: string;
}

/** Where everything in the hero stands. All measures are shares of the stage, 0 to 1. */
export interface StageState {
  /** Right end of the name. The letters widen to reach it. */
  nameEnd: number;
  /** Right end of the second line, which stays clear of the portrait. */
  surnameEnd: number;
  /** Left edge of the yellow panel. 1 hides it. */
  panel: number;
  /** Center of the portrait, and how far it has moved toward the right edge. */
  portraitX: number;
  toEdge: number;
  portraitTop: number;
  portraitHeight: number;
  /** Position in the picture sequence, 0 to 1. */
  smile: number;
}

/** Pointer position over the stage, 0 to 1. Energy fades in and out with use. */
export interface PointerState {
  x: number;
  y: number;
  energy: number;
}

/** What Judith can change while the stage is running. */
export interface HeroLook {
  /** How large she stands, 1 as drawn, and how far she is moved, as a share of the stage. */
  size: number;
  shift: number;
  lines: [string, string];
  field: Swatch;
  panel: Swatch;
}

export interface IHeroStage extends Destroyable {
  start(): Promise<void>;
  dress(look: HeroLook): void;
  onProgress(listener: (progress: number) => void): Unsubscribe;
}

export interface HeroStageOptions {
  canvas: HTMLCanvasElement;
  /** Tall element whose scroll distance drives the stage. */
  track: HTMLElement;
  frames: FrameSet;
  /** One or two pictures that take the place of the frames. Empty keeps them. */
  photos: string[];
  /** Addresses of uploaded frames. They win over photos. */
  reel: string[];
  /** Laid over the portrait while it moves, so the editor can tell when it is clicked. */
  spot: HTMLElement | null;
  look: HeroLook;
}

export type CreateHeroStage = (options: HeroStageOptions) => IHeroStage;
