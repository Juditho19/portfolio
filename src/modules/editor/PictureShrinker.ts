import type { Picture } from "@/types";

const LONGEST = 1800;
const QUALITIES = [0.84, 0.7, 0.55];
const LARGEST_BYTES = 900_000;

/** Turns any picture the browser can open into a small WebP. Also drops its location data. */
export class PictureShrinker {
  async shrink(file: File, alt: string): Promise<Picture> {
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error("This file could not be opened as a picture.");
    });
    const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    for (const quality of QUALITIES) {
      const src = canvas.toDataURL("image/webp", quality);
      if (!src.startsWith("data:image/webp")) {
        throw new Error("This browser cannot save WebP pictures. Please use Chrome or Edge.");
      }
      if (src.length * 0.75 < LARGEST_BYTES || quality === QUALITIES.at(-1)) {
        return { src, alt, width: canvas.width, height: canvas.height };
      }
    }
    throw new Error("This picture is too large.");
  }
}
