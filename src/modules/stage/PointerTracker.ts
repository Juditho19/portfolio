import type { Destroyable, PointerState } from "@/types";

/** Reports where the pointer is over an element, 0 to 1, and when it leaves. */
export class PointerTracker implements Destroyable {
  readonly target: PointerState = { x: 0.5, y: 0.5, energy: 0 };

  constructor(
    private readonly element: HTMLElement,
    private readonly onMove: () => void,
  ) {
    element.addEventListener("pointermove", this.move, { passive: true });
    element.addEventListener("pointerleave", this.leave, { passive: true });
  }

  destroy(): void {
    this.element.removeEventListener("pointermove", this.move);
    this.element.removeEventListener("pointerleave", this.leave);
  }

  private readonly move = ({ pointerType, clientX, clientY }: PointerEvent) => {
    if (pointerType === "touch") return;
    const box = this.element.getBoundingClientRect();
    this.target.x = (clientX - box.left) / box.width;
    this.target.y = (clientY - box.top) / box.height;
    this.target.energy = 1;
    this.onMove();
  };

  private readonly leave = () => {
    this.target.energy = 0;
    this.onMove();
  };
}
