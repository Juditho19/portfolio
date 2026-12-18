import { LivingWord } from "@/modules/stage";
import type { Design, Destroyable } from "@/types";

const WORKING = "PUBLISH";
const DONE = "LIVE";
const RISE_MS = 900;
const SWEEP_MS = 620;
const SWEEP_DELAY = 110;
/** How quickly the liquid follows the real progress, in milliseconds. */
const CATCH_UP = 900;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const ease = (value: number) => 1 - (1 - clamp(value)) ** 3;

/**
 * The show while a change goes live: giant letters that breathe and fill up.
 * When the new version is out, her five colors sweep up and the word turns to LIVE.
 */
export class PublishScene implements Destroyable {
  private readonly context: CanvasRenderingContext2D;
  private readonly observer: ResizeObserver;
  private readonly working = new LivingWord(WORKING);
  private readonly done = new LivingWord(DONE);
  private target = 0;
  private level = 0;
  private started: number | null = null;
  private finished: number | null = null;
  private last = 0;
  private request: number | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly colors: Design["colors"],
    /** No waves and no sweep: the letters simply show how far it is. */
    private readonly calm: boolean,
  ) {
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw on a canvas");
    this.context = context;
    this.observer = new ResizeObserver(() => this.wake());
    this.observer.observe(canvas);
    this.wake();
  }

  /** 0 to 1. At 1 the finale plays. */
  progress(share: number): void {
    this.target = clamp(share);
    this.wake();
  }

  destroy(): void {
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.observer.disconnect();
  }

  private wake(): void {
    this.request ??= requestAnimationFrame(this.tick);
  }

  private readonly tick = (time: number): void => {
    this.request = null;
    this.started ??= time;
    const elapsed = Math.min(64, time - this.last);
    this.last = time;
    const pull = this.target === 1 ? CATCH_UP / 3 : CATCH_UP;
    this.level = this.calm ? this.target : this.level + (this.target - this.level) * (1 - Math.exp(-elapsed / pull));
    if (this.target === 1 && this.level > 0.985) this.finished ??= time;
    this.paint(time);
    if (!this.calm) this.wake();
  };

  private paint(time: number): void {
    const { canvas, context: ctx, colors } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const pixels = { width: Math.round(width * ratio), height: Math.round(height * ratio) };
    if (canvas.width !== pixels.width || canvas.height !== pixels.height) Object.assign(canvas, pixels);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = colors.navy;
    ctx.fillRect(0, 0, width, height);

    const since = this.finished === null ? -1 : time - this.finished;
    const sweepEnds = this.calm ? 0 : SWEEP_DELAY * 4 + SWEEP_MS;
    if (since < sweepEnds) this.paintFilling(time, width, height);
    if (since >= 0) this.paintFinale(time, since, width, height);
  }

  private paintFilling(time: number, width: number, height: number): void {
    const { context: ctx, colors, level } = this;
    const rise = this.calm ? 1 : ease((time - (this.started ?? time)) / RISE_MS);
    const letters = this.word(this.working, time, width, height, rise);
    const { top, cap } = this.box(this.working, width, height);

    ctx.fillStyle = colors.sand;
    ctx.globalAlpha = 0.24;
    ctx.fill(letters);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.clip(letters);
    const surface = top + cap * (1.04 - level * 1.1);
    this.pour(surface - cap * 0.035, colors.terracotta, time / 620, width, height, cap);
    this.pour(surface, colors.beige, time / 480 + 2, width, height, cap);
    ctx.restore();
  }

  private pour(surface: number, color: string, phase: number, width: number, height: number, cap: number): void {
    const { context: ctx } = this;
    const swell = this.calm ? 0 : cap * 0.028;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 12; x += 12) {
      ctx.lineTo(x, surface + Math.sin(x / 85 + phase) * swell + Math.sin(x / 37 - phase * 1.3) * swell * 0.4);
    }
    ctx.lineTo(width + 12, height);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  /** Five panels in her colors, one after the other, then the last word. */
  private paintFinale(time: number, since: number, width: number, height: number): void {
    const { context: ctx, colors } = this;
    const panels = [colors.olive, colors.beige, colors.charcoal, colors.sand, colors.terracotta];
    panels.forEach((color, i) => {
      const share = this.calm ? 1 : ease((since - i * SWEEP_DELAY) / SWEEP_MS);
      if (!share) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(0, height * (1 - share), width, height * 1.2, 40 * (1 - share));
      ctx.fill();
    });
    const wait = SWEEP_DELAY * 4 + SWEEP_MS * 0.45;
    const rise = this.calm ? 1 : ease((since - wait) / RISE_MS);
    if (rise > 0) {
      ctx.fillStyle = colors.linen;
      ctx.fill(this.word(this.done, time, width, height, rise));
    }
  }

  private box(word: LivingWord, width: number, height: number) {
    const room = { width: width * 0.88, maxCap: height * 0.42 };
    const cap = word.capIn(room);
    return { left: width * 0.06, top: height * 0.34 - cap / 2, cap, ...room };
  }

  private word(word: LivingWord, time: number, width: number, height: number, rise: number): Path2D {
    const sway = this.calm ? 0.5 : 0.5 + 0.62 * Math.sin(time / 900);
    return word.path(this.box(word, width, height), {
      pointer: sway,
      energy: this.calm ? 0 : 0.85,
      shift: (letter, count) => (1 - ease(rise * (1 + 0.08 * count) - letter * 0.08)) * height,
    });
  }
}
