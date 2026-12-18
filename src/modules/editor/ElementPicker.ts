import type { Destroyable } from "@/types";

const PLACE = "[data-edit]";

/** While on, a click on the page chooses what to edit instead of following links. */
export class ElementPicker implements Destroyable {
  constructor(private readonly onPick: (path: string) => void) {
    document.documentElement.dataset.editing = "true";
    document.addEventListener("click", this.pick, true);
  }

  destroy(): void {
    delete document.documentElement.dataset.editing;
    document.removeEventListener("click", this.pick, true);
  }

  private readonly pick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target.closest("[data-editor]")) return;
    const place = target.closest<HTMLElement>(PLACE);
    // Links still move around the page; everything that would leave it stays put.
    if (place || target.closest("a:not([href^='#'])")) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (place?.dataset.edit) this.onPick(place.dataset.edit);
  };
}
