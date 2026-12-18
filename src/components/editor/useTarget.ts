import { useEffect, type RefObject } from "react";

/** The field that was clicked on the page. turn grows, so the same one can be clicked twice. */
export interface Target {
  group: string;
  field: string;
  turn: number;
}

/** Brings the chosen field into view and puts the cursor in it. */
export function useTarget(list: RefObject<HTMLElement | null>, target: Target | null): void {
  useEffect(() => {
    if (!target) return;
    const place = list.current?.querySelector<HTMLElement>(`[data-field="${target.field}"]`);
    place?.scrollIntoView({ block: "center" });
    place?.querySelector<HTMLElement>("input, textarea, button, select")?.focus({ preventScroll: true });
  }, [list, target]);
}
