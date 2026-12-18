import type { Destroyable } from "@/types";

const REACH = 90;
const PULL = 0.32;

/** Pulls an element a little toward a pointer that comes near it. */
export class Magnet implements Destroyable {
  private request: number | null = null;
  private x = 0;
  private y = 0;

  constructor(private readonly element: HTMLElement) {
    element.style.transition = "translate 420ms cubic-bezier(0.16, 1, 0.3, 1)";
    window.addEventListener("pointermove", this.move, { passive: true });
  }

  destroy(): void {
    window.removeEventListener("pointermove", this.move);
    if (this.request !== null) cancelAnimationFrame(this.request);
    this.element.style.translate = "";
    this.element.style.transition = "";
  }

  private readonly move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    this.x = event.clientX;
    this.y = event.clientY;
    this.request ??= requestAnimationFrame(this.pull);
  };

  private readonly pull = () => {
    this.request = null;
    const { element } = this;
    const box = element.getBoundingClientRect();
    const outside = Math.hypot(
      Math.max(box.left - this.x, 0, this.x - box.right),
      Math.max(box.top - this.y, 0, this.y - box.bottom),
    );
    const strength = Math.max(0, 1 - outside / REACH) * PULL;
    const x = (this.x - (box.left + box.width / 2)) * strength;
    const y = (this.y - (box.top + box.height / 2)) * strength;
    element.style.translate = strength
      ? `${Math.max(-18, Math.min(18, x)).toFixed(1)}px ${Math.max(-12, Math.min(12, y)).toFixed(1)}px`
      : "";
  };
}
