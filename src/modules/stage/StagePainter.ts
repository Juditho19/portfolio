import type { Destroyable, HeroLook, IFrameLoader, PointerState, StageState, Swatch } from "@/types";
import { LivingWord } from "./LivingWord";
import { clamp, easeInOut, easeOut, lerp } from "./math";

const MAX_PIXEL_RATIO = 2;
const LETTER_DELAY = 0.05;
/** How far the layers shift for a pointer at the edge, in pixels. Near things move more. */
const DEPTH = { portrait: 26, panel: -8, name: -14 };
/** Share of the frames she turns through as the pointer crosses the stage. */
const TURN = 0.46;
/** Height kept free below the name for the role, line and buttons, in pixels. */
const WORDS_HEIGHT = 245;

export interface StageMoment {
  state: StageState;
  pointer: PointerState;
  /** 0 to 1 while the stage opens, then 1. */
  entrance: number;
}

/** Draws the two grounds, the living name and the portrait. Holds no state about the story. */
export class StagePainter implements Destroyable {
  private readonly context: CanvasRenderingContext2D;
  private name!: LivingWord;
  private surname!: LivingWord;
  private field!: Swatch;
  private panel!: Swatch;
  private size = 1;
  private shift = 0;
  private readonly observer: ResizeObserver;
  private width = 0;
  private height = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly loader: IFrameLoader,
    private readonly frameCount: number,
    look: HeroLook,
    private readonly spot: HTMLElement | null,
    onResize: () => void,
  ) {
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw on a canvas");
    this.context = context;
    this.dress(look);
    this.measure();
    this.observer = new ResizeObserver(() => {
      this.measure();
      onResize();
    });
    this.observer.observe(canvas);
  }

  dress({ lines, field, panel, size, shift }: HeroLook): void {
    this.size = size;
    this.shift = shift;
    this.name = new LivingWord(lines[0]);
    this.surname = new LivingWord(lines[1]);
    this.field = field;
    this.panel = panel;
  }

  paint(moment: StageMoment): void {
    const { context: ctx, width, height } = this;
    if (!width || !height) return;
    const { state, pointer, entrance } = moment;
    const lean = { x: (pointer.x - 0.5) * pointer.energy, y: (pointer.y - 0.5) * pointer.energy };
    const letters = this.letters(moment, lean.x * DEPTH.name);

    // Phones have one ground. It is the panel's, where her dark top stands out.
    const field = state.panel < 1 ? this.field : this.panel;
    ctx.fillStyle = field.ground;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = field.ink;
    ctx.fill(letters);

    if (state.panel < 1) {
      const open = easeOut(clamp(entrance * 1.5));
      const left = lerp(width, state.panel * width, open) + lean.x * DEPTH.panel;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(left, 0, width - left + 40, height + 40, 28);
      ctx.clip();
      ctx.fillStyle = this.panel.ground;
      ctx.fillRect(left, 0, width - left, height);
      ctx.fillStyle = this.panel.ink;
      ctx.fill(letters);
      ctx.restore();
    }
    this.paintPortrait(moment, lean);
  }

  destroy(): void {
    this.observer.disconnect();
  }

  private measure(): void {
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.context.imageSmoothingQuality = "high";
  }

  /** First name giant, the rest below it, both answering the same pointer. */
  private letters({ state, pointer, entrance }: StageMoment, shiftX: number): Path2D {
    const { width, height } = this;
    const upright = width / height < 0.8;
    const margin = upright ? width * 0.05 : Math.max(24, width * 0.026);
    const top = upright ? 84 : Math.max(88, height * 0.125);
    const left = margin + shiftX;
    const room = height - top - WORDS_HEIGHT;

    const line = (word: LivingWord, end: number, at: number, maxCap: number, delay: number) => {
      const box = {
        left, top: at, width: end * width - margin, maxCap, align: "left" as const,
      };
      const across = clamp((pointer.x * width - left) / box.width, -0.5, 1.5);
      const down = (pointer.y * height - at - maxCap / 2) / (height * 0.34);
      return word.path(box, {
        pointer: across,
        energy: pointer.energy * Math.exp(-down * down),
        shift: (letter, count) => {
          const spread = LETTER_DELAY * (count - 1);
          const share = clamp((entrance - delay) * 1.5) * (1 + spread) - letter * LETTER_DELAY;
          return (1 - easeInOut(clamp(share))) * height;
        },
      });
    };

    const nameCap = this.name.capIn({
      width: state.nameEnd * width - margin,
      maxCap: upright ? height * 0.155 : room * 0.7,
    });
    const gap = Math.max(12, nameCap * 0.085);
    const path = line(this.name, state.nameEnd, top, nameCap, 0);
    const surnameCap = upright ? height * 0.075 : room * 0.22;
    path.addPath(line(this.surname, state.surnameEnd, top + nameCap + gap, surnameCap, 0.16));
    return path;
  }

  private paintPortrait({ state, pointer, entrance }: StageMoment, lean: { x: number; y: number }): void {
    const last = this.frameCount - 1;
    const turn = lean.x * TURN * last;
    const image = this.loader.nearest(Math.round(clamp(state.smile * last + turn, 0, last)));
    if (!image) return;

    const { width: imageWidth, height: imageHeight } = image as HTMLImageElement | HTMLCanvasElement;
    const arrive = easeOut(clamp(entrance * 1.15));
    const closer = 1 + pointer.energy * 0.012;
    const full = state.portraitHeight * this.height * closer;
    const height = full * this.size;
    const width = (height * imageWidth) / imageHeight;
    const free = (state.portraitX + this.shift) * this.width - width / 2 + lean.x * DEPTH.portrait;
    // At the edge she stays against it, because the photograph ends there.
    const left = lerp(free, this.width - width, state.toEdge);
    // A smaller or larger picture keeps standing on the same ground.
    const top = state.portraitTop * this.height + full - height + lean.y * 14 + 7;
    this.context.drawImage(image, lerp(-width, left, arrive), top, width, height);
    if (this.spot && document.documentElement.dataset.editing) {
      Object.assign(this.spot.style, {
        left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, translate: "none",
      });
    }
  }
}
