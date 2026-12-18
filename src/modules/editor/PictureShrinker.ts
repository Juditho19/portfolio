import type { Picture } from "@/types";
import { PictureOpener } from "./PictureOpener";

const LONGEST = 1800;
/** The shape of the hero's frames, at a size that stays sharp on large screens. */
const PORTRAIT = { width: 1080, height: 1635 };
/** Roundness of a whole photo, as a share of its width. */
const CORNER = 0.065;
const QUALITIES = [0.84, 0.7, 0.55];
const LARGEST_BYTES = 900_000;
/** A pixel fainter than this counts as background. */
const FAINT = 24;
const SCAN = 240;

export interface Box { x: number; y: number; width: number; height: number }

/** Turns any picture the browser can open into a small WebP. Also drops its location data. */
export class PictureShrinker {
  async shrink(file: File, alt: string, portrait = false): Promise<Picture> {
    const bitmap = await new PictureOpener().open(file);
    const canvas = portrait ? this.asPortrait(bitmap) : this.asIs(bitmap);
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

  private asIs(bitmap: ImageBitmap): HTMLCanvasElement {
    const scale = Math.min(1, LONGEST / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = this.sheet(bitmap.width * scale, bitmap.height * scale);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  private asPortrait(bitmap: ImageBitmap): HTMLCanvasElement {
    return this.stand(bitmap, this.cutOut(bitmap), PORTRAIT);
  }

  /**
   * A cut-out stands on the lower edge; a whole photo fills the shape and gets round corners.
   * person is the part to show of a cut-out, or null for a whole photo.
   */
  stand(bitmap: ImageBitmap, person: Box | null, { width, height }: { width: number; height: number }): HTMLCanvasElement {
    const { canvas, context } = this.sheet(width, height);
    if (person) {
      const scale = Math.min(width / person.width, height / person.height);
      const wide = person.width * scale;
      const tall = person.height * scale;
      context.drawImage(bitmap, person.x, person.y, person.width, person.height, (width - wide) / 2, height - tall, wide, tall);
      return canvas;
    }
    const scale = Math.max(width / bitmap.width, height / bitmap.height);
    const wide = bitmap.width * scale;
    const tall = bitmap.height * scale;
    context.beginPath();
    context.roundRect(0, 0, width, height, [width * CORNER, width * CORNER, 0, 0]);
    context.clip();
    // Faces are mostly in the upper part, so less is cut off there.
    context.drawImage(bitmap, (width - wide) / 2, (height - tall) * 0.2, wide, tall);
    return canvas;
  }

  /** The part of a transparent picture that has something in it, or null for a whole photo. */
  cutOut(bitmap: ImageBitmap): Box | null {
    const scale = Math.min(1, SCAN / Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = this.sheet(bitmap.width * scale, bitmap.height * scale);
    const { width, height } = canvas;
    context.drawImage(bitmap, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);
    let [left, top, right, bottom, empty] = [width, height, -1, -1, 0];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (data[(y * width + x) * 4 + 3] < FAINT) {
          empty += 1;
          continue;
        }
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < 0) throw new Error("This picture is empty.");
    if (empty < width * height * 0.05) return null;
    const across = bitmap.width / width;
    const down = bitmap.height / height;
    return { x: left * across, y: top * down, width: (right - left + 1) * across, height: (bottom - top + 1) * down };
  }

  private sheet(width: number, height: number) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot prepare pictures.");
    context.imageSmoothingQuality = "high";
    return { canvas, context };
  }
}
