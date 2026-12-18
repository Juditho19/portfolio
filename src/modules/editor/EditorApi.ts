import type { SiteContent } from "@/types";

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

  /** Uploads new pictures, then saves everything as one commit. */
  async publish(draft: SiteContent, base: string): Promise<{ commit: string; content: SiteContent }> {
    const images = new Map<string, { name: string; blob: string }>();
    for (const data of this.newPictures(draft)) {
      const { blob } = await this.call<{ blob: string }>("image", { data: data.slice(DATA.length) });
      images.set(data, { name: `${blob.slice(0, 20)}.webp`, blob });
    }
    const content = this.swap(draft, (src) => {
      const image = images.get(src);
      return image ? `/images/uploads/${image.name}` : src;
    });
    const { commit } = await this.call<{ commit: string }>("publish", {
      content,
      base,
      images: [...new Map([...images.values()].map((image) => [image.name, image])).values()],
    });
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
    const answer = await fetch(`/api/editor/${name}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    const data = await answer.json().catch(() => ({}));
    if (!answer.ok) {
      throw new EditorApiError(answer.status, data.message ?? "Something went wrong. Try again.", data.path);
    }
    return data as T;
  }
}
