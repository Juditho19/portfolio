import type { Destroyable } from "@/types";

/**
 * Writes an element's own scroll progress to the CSS variable --p, so styles
 * can follow the scroll. "pass": from entering to leaving the screen.
 * "pin": across the distance for which a sticky child is held.
 */
export class ViewProgress implements Destroyable {
  private request: number | null = null;
  private last = -1;
  private readonly observer: IntersectionObserver;
  private readonly wake = () => {
    this.request ??= requestAnimationFrame(() => this.measure());
  };

  constructor(
    private readonly element: HTMLElement,
    private readonly mode: "pass" | "pin" = "pass",
    private readonly onChange: (progress: number) => void = () => {},
  ) {
    this.observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", this.wake, { passive: true });
      } else {
        window.removeEventListener("scroll", this.wake);
      }
      this.wake();
    });
    this.observer.observe(element);
    window.addEventListener("resize", this.wake, { passive: true });
  }

  destroy(): void {
    this.observer.disconnect();
    window.removeEventListener("scroll", this.wake);
    window.removeEventListener("resize", this.wake);
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.request = null;
    this.element.style.removeProperty("--p");
  }

  private measure(): void {
    this.request = null;
    const { top, height } = this.element.getBoundingClientRect();
    const view = window.innerHeight;
    const [start, distance] =
      this.mode === "pin" ? [0, height - view] : [view, height + view];
    if (distance <= 0) return;
    const progress = Math.min(1, Math.max(0, (start - top) / distance));
    if (Math.abs(progress - this.last) < 0.0005) return;
    this.last = progress;
    this.element.style.setProperty("--p", progress.toFixed(4));
    this.onChange(progress);
  }
}
