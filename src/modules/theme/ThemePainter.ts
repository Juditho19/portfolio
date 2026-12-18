import type { ThemeName } from "@/types";

/** Repaints the page. The color roles of each theme are in tokens.css. */
export class ThemePainter {
  constructor(private readonly root: HTMLElement) {}

  /** The new color opens from this point of the screen where the browser can. */
  paint(theme: ThemeName, x: number, y: number): void {
    const apply = () => {
      this.root.dataset.theme = theme;
    };
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) {
      apply();
      return;
    }
    this.root.style.setProperty("--from-x", `${x}px`);
    this.root.style.setProperty("--from-y", `${y}px`);
    document.startViewTransition(apply);
  }
}
