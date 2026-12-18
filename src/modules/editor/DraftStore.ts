import type { SiteContent } from "@/types";
import { write } from "./path";

const STEPS = 100;
/** Typing in one field within this time counts as one step to undo. */
const PAUSE_MS = 900;

/** The draft and its history. Never touches the page or the network. */
export class DraftStore {
  private readonly listeners = new Set<() => void>();
  private past: SiteContent[] = [];
  private future: SiteContent[] = [];
  private last = { path: "", time: 0 };

  constructor(
    private published: SiteContent,
    private current: SiteContent = published,
    private readonly now: () => number = Date.now,
  ) {}

  /** Arrow functions, because React calls these two on their own. */
  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  readonly snapshot = (): SiteContent => this.current;

  set(path: string, value: unknown): void {
    const time = this.now();
    const typing = path === this.last.path && time - this.last.time < PAUSE_MS;
    if (!typing) this.past = [...this.past.slice(1 - STEPS), this.current];
    this.last = { path, time };
    this.future = [];
    this.show(write(this.current, path, value));
  }

  undo(): void {
    const before = this.past.at(-1);
    if (!before) return;
    this.past = this.past.slice(0, -1);
    this.future = [this.current, ...this.future];
    this.settle(before);
  }

  redo(): void {
    const [after, ...rest] = this.future;
    if (!after) return;
    this.future = rest;
    this.past = [...this.past, this.current];
    this.settle(after);
  }

  /** Back to what is live. Undo brings the draft back. */
  discard(): void {
    if (!this.changed()) return;
    this.past = [...this.past, this.current];
    this.future = [];
    this.settle(this.published);
  }

  /** The draft has gone live: this is the new starting point. */
  accept(published: SiteContent): void {
    this.published = published;
    this.past = [];
    this.future = [];
    this.settle(published);
  }

  changed(): boolean {
    return JSON.stringify(this.current) !== JSON.stringify(this.published);
  }

  canUndo(): boolean {
    return this.past.length > 0;
  }

  canRedo(): boolean {
    return this.future.length > 0;
  }

  private settle(content: SiteContent): void {
    this.last = { path: "", time: 0 };
    this.show(content);
  }

  private show(content: SiteContent): void {
    this.current = content;
    for (const listener of this.listeners) listener();
  }
}
