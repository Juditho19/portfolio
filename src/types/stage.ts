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
  look: HeroLook;
}

export type CreateHeroStage = (options: HeroStageOptions) => IHeroStage;
