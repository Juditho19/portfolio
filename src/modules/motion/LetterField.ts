import type { Destroyable } from "@/types";

const NARROW = 62;
const WIDE = 125;

/** Letters of a heading widen as the pointer comes near. Expects one span per letter. */
export class LetterField implements Destroyable {
  private request: number | null = null;
  private x = 0;

  constructor(
    private readonly area: HTMLElement,
    private readonly letters: HTMLElement[],
    private readonly resting: number,
  ) {
    area.addEventListener("pointermove", this.move, { passive: true });
    area.addEventListener("pointerleave", this.leave, { passive: true });
  }

  destroy(): void {
    this.area.removeEventListener("pointermove", this.move);
    this.area.removeEventListener("pointerleave", this.leave);
    if (this.request !== null) cancelAnimationFrame(this.request);
  }

  private readonly move = (event: PointerEvent) => {
    this.x = event.clientX;
    this.request ??= requestAnimationFrame(this.shape);
  };

  private readonly leave = () => {
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.request = null;
    for (const letter of this.letters) letter.style.fontStretch = `${this.resting}%`;
  };

  /** The sum of widths stays level: what the near letters gain, the far ones give up. */
  private readonly shape = () => {
    this.request = null;
    const box = this.area.getBoundingClientRect();
    const pulls = this.letters.map((letter) => {
      const { left, width } = letter.getBoundingClientRect();
      const distance = (left + width / 2 - this.x) / (box.width * 0.16);
      return Math.exp(-distance * distance);
    });
    const average = pulls.reduce((sum, pull) => sum + pull, 0) / pulls.length;
    this.letters.forEach((letter, i) => {
      const width = this.resting + (pulls[i] - average) * 62;
      letter.style.fontStretch = `${Math.min(WIDE, Math.max(NARROW, width)).toFixed(1)}%`;
    });
  };
}
