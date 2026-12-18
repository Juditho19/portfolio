import type { StageState } from "@/types";
import { clamp, easeInOut, lerp } from "./math";

export interface CameraPath {
  from: Omit<StageState, "smile">;
  to: Omit<StageState, "smile">;
}

/** The opening holds for a moment, the move ends before the stage folds into a card. */
const MOVE = { start: 0.06, end: 0.8 };
const SMILE_END = 0.84;

/** Her picture travels from the middle to the right edge and comes closer. */
export const WIDE: CameraPath = {
  from: {
    nameEnd: 0.455, surnameEnd: 0.365, panel: 0.55,
    portraitX: 0.555, toEdge: 0, portraitTop: 0.14, portraitHeight: 0.86,
  },
  to: {
    nameEnd: 0.6, surnameEnd: 0.5, panel: 0.46,
    portraitX: 0.8, toEdge: 1, portraitTop: 0.07, portraitHeight: 1.22,
  },
};

/** On phones the name sits on top and she comes up from the lower right. */
export const TALL: CameraPath = {
  from: {
    nameEnd: 0.95, surnameEnd: 0.95, panel: 1,
    portraitX: 0.64, toEdge: 0, portraitTop: 0.475, portraitHeight: 0.43,
  },
  to: {
    nameEnd: 0.95, surnameEnd: 0.95, panel: 1,
    portraitX: 0.5, toEdge: 0, portraitTop: 0.47, portraitHeight: 0.66,
  },
};

/** Knows where the camera is at any point of the scroll. */
export class CameraScore {
  constructor(private readonly path: CameraPath) {}

  at(progress: number): StageState {
    const share = easeInOut(clamp((progress - MOVE.start) / (MOVE.end - MOVE.start)));
    const { from, to } = this.path;
    const move = (key: keyof CameraPath["from"]) => lerp(from[key], to[key], share);
    return {
      nameEnd: move("nameEnd"),
      surnameEnd: move("surnameEnd"),
      panel: move("panel"),
      portraitX: move("portraitX"),
      toEdge: move("toEdge"),
      portraitTop: move("portraitTop"),
      portraitHeight: move("portraitHeight"),
      smile: clamp(progress / SMILE_END),
    };
  }
}
