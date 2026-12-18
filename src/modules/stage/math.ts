export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, share: number) =>
  from + (to - from) * share;

export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

export const easeOut = (t: number) => 1 - (1 - t) ** 4;

/** Moves toward a target at the same pace on every screen refresh rate. */
export const follow = (value: number, target: number, ms: number, halfLife: number) =>
  target + (value - target) * 2 ** (-ms / halfLife);

/** Runs back and forth between 0 and last, so a sequence never jumps. */
export const bounce = (value: number, last: number) => {
  const turn = ((value % (2 * last)) + 2 * last) % (2 * last);
  return turn > last ? 2 * last - turn : turn;
};
