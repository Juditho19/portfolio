import type { HeroReel, SiteContent } from "@/types";
import type { Reel } from "./ReelMaker";

const DATA = "data:image/webp;base64,";
const WAIT_MS = 5000;
const GIVE_UP_MS = 6 * 60 * 1000;

export class EditorApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The field that was refused, if it was one. */
    readonly path?: string,
  ) {
    super(message);
  }
}

/** Talks to this site's own server. The GitHub token never reaches the browser. */
export class EditorApi {
  async signedIn(): Promise<boolean> {
    return this.call("session").then(() => true, () => false);
  }

  latest(): Promise<{ content: SiteContent; base: string }> {
    return this.call("content");
  }

  async signOut(): Promise<void> {
    await this.call("logout", {});
  }

  /** Stores a moving portrait right away: it is too large to wait in the draft. */
  async storeReel({ large, small, poster }: Reel, onPart: (done: number, total: number) => void): Promise<HeroReel> {
    const total = large.parts.length + small.parts.length + 1;
    let done = 0;
    const send = async <T>(work: Promise<T>) => {
      const result = await work;
      done += 1;
      onPart(done, total);
      return result;
    };
    const store = async (parts: Uint8Array<ArrayBuffer>[]) => {
      const sources: string[] = [];
      for (const part of parts) sources.push((await send(this.call<{ src: string }>("reel", part))).src);
      return sources;
    };
    onPart(0, total);
    const bytes = new Uint8Array(await poster.arrayBuffer());
    const data = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
    const { src } = await send(this.call<{ src: string }>("image", { data }));
    const size = await createImageBitmap(poster);
    return {
      poster: { src, alt: "", width: size.width, height: size.height },
      large: { count: large.count, parts: await store(large.parts) },
      small: { count: small.count, parts: await store(small.parts) },
    };
  }

  /** Puts new pictures in the store, then saves everything as one commit. */
  async publish(
    draft: SiteContent,
    base: string,
    onPicture: (done: number, total: number) => void = () => {},
  ): Promise<{ commit: string; content: SiteContent }> {
    const stored = new Map<string, string>();
    const pictures = this.newPictures(draft);
    for (const data of pictures) {
      onPicture(stored.size, pictures.length);
      const { src } = await this.call<{ src: string }>("image", { data: data.slice(DATA.length) });
      stored.set(data, src);
    }
    onPicture(stored.size, pictures.length);
    const content = this.swap(draft, (text) => stored.get(text) ?? text);
    const { commit } = await this.call<{ commit: string }>("publish", { content, base });
    return { commit, content };
  }

  /** Resolves to true once the page is served from this commit. */
  async live(commit: string): Promise<boolean> {
    for (let waited = 0; waited < GIVE_UP_MS; waited += WAIT_MS) {
      await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
      const version = await this.call<{ commit: string | null }>("version").catch(() => null);
      if (version?.commit === commit) return true;
    }
    return false;
  }

  private newPictures(draft: SiteContent): string[] {
    const found = new Set<string>();
    this.swap(draft, (text) => {
      if (text.startsWith(DATA)) found.add(text);
      return text;
    });
    return [...found];
  }

  /** A copy with every text passed through change. */
  private swap<T>(value: T, change: (text: string) => string): T {
    if (typeof value === "string") return change(value) as T;
    if (Array.isArray(value)) return value.map((item) => this.swap(item, change)) as T;
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [key, this.swap(item, change)]),
      ) as T;
    }
    return value;
  }

  private async call<T>(name: string, body?: unknown): Promise<T> {
    const raw = body instanceof Uint8Array;
    const answer = await fetch(`/api/editor/${name}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": raw ? "application/octet-stream" : "application/json" } : undefined,
      body: raw ? (body as Uint8Array<ArrayBuffer>) : body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = await answer.json().catch(() => ({}));
    if (!answer.ok) {
      throw new EditorApiError(answer.status, data.message ?? "Something went wrong. Try again.", data.path);
    }
    return data as T;
  }
}
