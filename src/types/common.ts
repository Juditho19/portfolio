/** Anything that adds a listener, timer or animation frame implements this. */
export interface Destroyable {
  destroy(): void;
}

export type Unsubscribe = () => void;

