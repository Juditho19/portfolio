import { createHash } from "node:crypto";
import { put } from "@vercel/blob";
import { PICTURE_FOLDER, REEL_FOLDER } from "./host";

const YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Keeps uploads in Vercel Blob. Vercel gives the project its key when the store is connected. */
export class PictureStore {
  save(webp: Buffer): Promise<string> {
    return this.put(PICTURE_FOLDER, "webp", "image/webp", webp);
  }

  saveReel(reel: Buffer): Promise<string> {
    return this.put(REEL_FOLDER, "reel", "application/octet-stream", reel);
  }

  /** Returns the public address. The name comes from the content, so it never goes stale. */
  private async put(folder: string, ending: string, contentType: string, bytes: Buffer): Promise<string> {
    const name = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
    const { url } = await put(`${folder}/${name}.${ending}`, bytes, {
      access: "public",
      contentType,
      allowOverwrite: true,
      cacheControlMaxAge: YEAR_SECONDS,
    });
    // URL writes the host in small letters, the way the content rules expect it.
    return new URL(url).href;
  }
}
