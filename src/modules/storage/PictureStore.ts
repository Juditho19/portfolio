import { createHash } from "node:crypto";
import { put } from "@vercel/blob";
import { PICTURE_FOLDER } from "./host";

const YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Keeps uploaded pictures in Vercel Blob. Vercel gives the project its key when the store is connected. */
export class PictureStore {
  /** Returns the picture's public address. The name comes from its content, so it never goes stale. */
  async save(webp: Buffer): Promise<string> {
    const name = createHash("sha256").update(webp).digest("hex").slice(0, 32);
    const { url } = await put(`${PICTURE_FOLDER}/${name}.webp`, webp, {
      access: "public",
      contentType: "image/webp",
      allowOverwrite: true,
      cacheControlMaxAge: YEAR_SECONDS,
    });
    // URL writes the host in small letters, the way the content rules expect it.
    return new URL(url).href;
  }
}
