import { CAP_HEIGHT, GLYPHS, type Glyph } from "./glyphs";
import { clamp, lerp } from "./math";

export interface WordBox {
  left: number;
  top: number;
  width: number;
  /** Tallest the capitals may stand. Long words stop shorter. */
  maxCap: number;
  /** Where a word stands that cannot fill its box. Centered if absent. */
  align?: "left";
}

export interface WordPose {
  /** Pointer position across the box, 0 to 1. */
  pointer: number;
  /** How strongly letters near the pointer widen, 0 to 1. */
  energy: number;
  /** Vertical shift of each letter in pixels. */
  shift: (letter: number, count: number) => number;
}

const REACH = 0.17;
const SWELL = 2.3;
/** Width setting between the two drawn masters: 0 narrow, 1 wide. */
const THINNEST = -0.25;
const WIDEST = 2.3;
/** A word stands as tall as its box allows while its letters are at least this wide. */
const RESTING = 0.1;

/** A word whose letters are redrawn wider or narrower, always filling its box. */
export class LivingWord {
  private readonly glyphs: Glyph[];

  constructor(text: string) {
    this.glyphs = [...text].flatMap((letter) => GLYPHS[letter] ?? []);
  }

  /** Height the capitals will have in this box. */
  capIn(box: Pick<WordBox, "width" | "maxCap">): number {
    if (!this.glyphs.length) return 0;
    return Math.min(box.maxCap, (box.width * CAP_HEIGHT) / this.length(() => RESTING));
  }

  path(box: WordBox, pose: WordPose): Path2D {
    const path = new Path2D();
    if (!this.glyphs.length) return path;
    const cap = this.capIn(box);
    const scale = cap / CAP_HEIGHT;
    const widths = this.fit(box.width / scale, pose);
    const natural = this.length((i) => widths[i]) * scale;
    let x = box.align === "left" ? box.left : box.left + Math.max(0, box.width - natural) / 2;

    this.glyphs.forEach((glyph, i) => {
      const baseline = box.top + cap + pose.shift(i, this.glyphs.length);
      this.trace(path, glyph, widths[i], x, baseline, scale);
      x += this.advance(glyph, widths[i]) * scale;
    });
    return path;
  }

  /** Widens letters near the pointer, then narrows all until the word fits. */
  private fit(target: number, { pointer, energy }: WordPose): number[] {
    const count = this.glyphs.length;
    const swell = this.glyphs.map((_, i) => {
      const distance = ((i + 0.5) / count - pointer) / REACH;
      return energy * SWELL * Math.exp(-distance * distance);
    });
    const at = (base: number) => swell.map((extra) => clamp(base + extra, THINNEST, WIDEST));
    let low = THINNEST;
    let high = WIDEST;
    for (let step = 0; step < 14; step += 1) {
      const middle = (low + high) / 2;
      const widths = at(middle);
      if (this.length((i) => widths[i]) > target) high = middle;
      else low = middle;
    }
    return at(low);
  }

  private length(width: (letter: number) => number): number {
    return this.glyphs.reduce((sum, glyph, i) => sum + this.advance(glyph, width(i)), 0);
  }

  private advance(glyph: Glyph, width: number): number {
    return lerp(glyph.advance[0], glyph.advance[1], width);
  }

  private trace(
    path: Path2D, glyph: Glyph, width: number, x: number, baseline: number, scale: number,
  ): void {
    let at = 0;
    const next = () => {
      const point: [number, number] = [
        x + lerp(glyph.narrow[at], glyph.wide[at], width) * scale,
        baseline - lerp(glyph.narrow[at + 1], glyph.wide[at + 1], width) * scale,
      ];
      at += 2;
      return point;
    };
    for (const op of glyph.ops) {
      if (op === "M") path.moveTo(...next());
      else if (op === "L") path.lineTo(...next());
      else if (op === "Q") path.quadraticCurveTo(...next(), ...next());
      else if (op === "C") path.bezierCurveTo(...next(), ...next(), ...next());
      else path.closePath();
    }
  }
}
