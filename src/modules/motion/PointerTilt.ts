import type { Destroyable } from "@/types";

/** Writes the pointer's place over an element to --mx and --my, -0.5 to 0.5, and --on. */
export class PointerTilt implements Destroyable {
  private request: number | null = null;
  private x = 0;
  private y = 0;

  constructor(private readonly element: HTMLElement) {
    element.addEventListener("pointermove", this.move, { passive: true });
    element.addEventListener("pointerleave", this.leave, { passive: true });
  }

  destroy(): void {
    this.element.removeEventListener("pointermove", this.move);
    this.element.removeEventListener("pointerleave", this.leave);
    if (this.request !== null) cancelAnimationFrame(this.request);
  }

  private readonly move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    this.x = event.clientX;
    this.y = event.clientY;
    this.request ??= requestAnimationFrame(() => {
      this.request = null;
      const box = this.element.getBoundingClientRect();
      this.write((this.x - box.left) / box.width - 0.5, (this.y - box.top) / box.height - 0.5, 1);
    });
  };

  private readonly leave = () => {
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.request = null;
    this.write(0, 0, 0);
  };

  private write(x: number, y: number, on: number): void {
    this.element.style.setProperty("--mx", x.toFixed(3));
    this.element.style.setProperty("--my", y.toFixed(3));
    this.element.style.setProperty("--on", String(on));
  }
}
