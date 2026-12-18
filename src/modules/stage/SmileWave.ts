import type { Destroyable, FrameSet, IFrameLoader, Swatch } from "@/types";
import { clamp, follow, lerp } from "./math";

const REACH = 0.2;

/**
 * One or more portraits side by side. Each smiles wider the closer the pointer
 * comes. A "transparent" ground lets the page show behind her.
 */
export class SmileWave implements Destroyable {
  private readonly context: CanvasRenderingContext2D;
  private readonly smiles: number[];
  private readonly observer: ResizeObserver;
  private pointer = -1;
  private request: number | null = null;
  private lastTime: number | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly loader: IFrameLoader,
    private readonly frames: FrameSet,
    private readonly swatches: Swatch[],
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot draw on a canvas");
    this.context = context;
    this.smiles = swatches.map(() => 0);
    this.observer = new ResizeObserver(() => this.wake());
    this.observer.observe(canvas);
    canvas.addEventListener("pointermove", this.move, { passive: true });
    canvas.addEventListener("pointerdown", this.move, { passive: true });
    canvas.addEventListener("pointerleave", this.leave, { passive: true });
  }

  wake = (): void => {
    this.request ??= requestAnimationFrame(this.tick);
  };

  /** Lets the scroll, not only the pointer, send the wave across. */
  sweep(position: number): void {
    this.pointer = position;
    this.wake();
  }

  destroy(): void {
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.observer.disconnect();
    this.canvas.removeEventListener("pointermove", this.move);
    this.canvas.removeEventListener("pointerdown", this.move);
    this.canvas.removeEventListener("pointerleave", this.leave);
    this.loader.destroy();
  }

  private readonly move = (event: PointerEvent) => {
    const box = this.canvas.getBoundingClientRect();
    this.sweep((event.clientX - box.left) / box.width);
  };

  private readonly leave = () => this.sweep(-1);

  private readonly tick = (time: number): void => {
    this.request = null;
    const elapsed = this.lastTime === null ? 16 : Math.min(64, time - this.lastTime);
    this.lastTime = time;
    let moving = false;
    this.smiles.forEach((smile, i) => {
      const distance = ((i + 0.5) / this.smiles.length - this.pointer) / REACH;
      const target = this.pointer < 0 ? 0 : Math.exp(-distance * distance);
      this.smiles[i] = follow(smile, target, elapsed, 90);
      moving ||= Math.abs(this.smiles[i] - smile) > 0.0005;
    });
    this.paint();
    if (moving) this.wake();
    else this.lastTime = null;
  };

  private paint(): void {
    const { canvas, context: ctx } = this;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, width, height);

    const weights = this.smiles.map((smile) => 1 + smile * 0.9);
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let x = 0;
    this.smiles.forEach((smile, i) => {
      const panel = (weights[i] / total) * width;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, 0, panel + 0.6, height);
      ctx.clip();
      ctx.fillStyle = this.swatches[i].ground;
      ctx.fillRect(x, 0, panel + 1, height);
      const image = this.loader.nearest(Math.round(clamp(smile) * (this.frames.count - 1)));
      if (image) {
        const ratioOf = this.frames.width / this.frames.height;
        const tall = Math.max(height * lerp(0.82, 0.98, smile), panel / ratioOf);
        const wide = tall * ratioOf;
        const left = clamp(x + panel / 2 - wide * 0.53, x + panel - wide, x);
        ctx.drawImage(image, left, height - tall, wide, tall);
      }
      ctx.restore();
      x += panel;
    });
  }
}
