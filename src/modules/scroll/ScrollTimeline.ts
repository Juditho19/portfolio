import type { IScrollTimeline, Unsubscribe } from "@/types";

/** Time for the distance to the scroll position to shrink to about a third. */
const FOLLOW_MS = 70;
const SETTLED = 0.0005;

/**
 * Turns scroll position into 0 to 1 progress. Progress follows the scroll with
 * a short glide, so the coarse steps of a mouse wheel still play every frame.
 */
export class ScrollTimeline implements IScrollTimeline {
  private readonly listeners = new Set<(progress: number) => void>();
  private progress: number;
  private request: number | null = null;
  private lastTime: number | null = null;
  private readonly wake = () => this.schedule();

  constructor(private readonly track: HTMLElement) {
    this.progress = this.measure();
    window.addEventListener("scroll", this.wake, { passive: true });
    window.addEventListener("resize", this.wake, { passive: true });
  }

  onProgress(listener: (progress: number) => void): Unsubscribe {
    this.listeners.add(listener);
    listener(this.progress);
    return () => {
      this.listeners.delete(listener);
    };
  }

  destroy(): void {
    window.removeEventListener("scroll", this.wake);
    window.removeEventListener("resize", this.wake);
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.request = null;
    this.listeners.clear();
  }

  private schedule(): void {
    this.request ??= requestAnimationFrame((time) => this.tick(time));
  }

  private tick(time: number): void {
    this.request = null;
    const target = this.measure();
    const elapsed = this.lastTime === null ? 1000 / 60 : time - this.lastTime;
    const gap = target - this.progress;

    if (Math.abs(gap) <= SETTLED) {
      this.progress = target;
      this.lastTime = null;
    } else {
      this.progress += gap * (1 - Math.exp(-elapsed / FOLLOW_MS));
      this.lastTime = time;
      this.schedule();
    }
    for (const listener of this.listeners) listener(this.progress);
  }

  private measure(): number {
    const { top, height } = this.track.getBoundingClientRect();
    const distance = height - window.innerHeight;
    if (distance <= 0) return 0;
    return Math.min(1, Math.max(0, -top / distance));
  }
}
