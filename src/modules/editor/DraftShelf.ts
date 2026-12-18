import type { SiteContent } from "@/types";

export interface SavedDraft {
  content: SiteContent;
  /** The version on GitHub this draft started from. */
  base: string;
}

const NAME = "judith-editor";
const KEY = "draft";

/** Keeps the draft in this browser, pictures included, until it is published or thrown away. */
export class DraftShelf {
  async take(): Promise<SavedDraft | null> {
    return this.run<SavedDraft | null>("readonly", (store) => store.get(KEY)).then((draft) => draft ?? null);
  }

  async put(draft: SavedDraft): Promise<void> {
    await this.run("readwrite", (store) => store.put(draft, KEY));
  }

  async clear(): Promise<void> {
    await this.run("readwrite", (store) => store.delete(KEY));
  }

  /** A browser that stores nothing still edits; the draft just ends with the tab. */
  private run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest): Promise<T | null> {
    return new Promise((resolve) => {
      try {
        const opening = indexedDB.open(NAME, 1);
        opening.onupgradeneeded = () => opening.result.createObjectStore(NAME);
        opening.onerror = () => resolve(null);
        opening.onsuccess = () => {
          const request = work(opening.result.transaction(NAME, mode).objectStore(NAME));
          request.onsuccess = () => {
            opening.result.close();
            resolve(request.result as T);
          };
          request.onerror = () => resolve(null);
        };
      } catch {
        resolve(null);
      }
    });
  }
}
