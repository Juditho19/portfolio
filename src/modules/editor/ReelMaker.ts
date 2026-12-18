import { packReel, type ReelFrame } from "@/modules/storage/reel";
import { FrameBox } from "./FrameBox";
import { PictureOpener } from "./PictureOpener";
import { PictureShrinker, type Box } from "./PictureShrinker";

/** Same sizes and frame counts as the original portrait. target is bytes a frame. */
const LARGE = { width: 720, height: 1090, most: 97, target: 60_000 };
const SMALL = { width: 540, height: 818, most: 49, target: 38_000 };
const QUALITIES = [0.7, 0.58, 0.46, 0.34, 0.22];
/** Every 16th frame comes first, so the portrait can move before all of it is there. */
const KEY_STEP = 16;
/** Vercel accepts 4.5 MB at a time. */
const LARGEST_PART = 3_800_000;


export interface Reel {
  large: { count: number; parts: Uint8Array<ArrayBuffer>[] };
  small: { count: number; parts: Uint8Array<ArrayBuffer>[] };
  poster: Blob;
}

/** Turns a zip of frames into two light moving portraits, for large screens and phones. */
export class ReelMaker {
  private readonly shrinker = new PictureShrinker();
  private readonly opener = new PictureOpener();

  async make(files: File[], onFrame: (done: number, total: number) => void): Promise<Reel> {
    const photos = await new FrameBox().open(files);
    const person = await this.person(photos);
    const picks = new Map(this.pick(photos.length, SMALL.most).map((at, i) => [at, i]));
    const large: ReelFrame[] = [];
    const small: ReelFrame[] = [];
    let quality: { large: number; small: number } | null = null;

    for (const [i, photo] of photos.entries()) {
      onFrame(i, photos.length);
      const bitmap = await this.open(photo);
      const sheets = {
        large: this.shrinker.stand(bitmap, person, LARGE),
        small: picks.has(i) ? this.shrinker.stand(bitmap, person, SMALL) : null,
      };
      bitmap.close();
      quality ??= {
        large: await this.qualityFor(sheets.large, LARGE.target),
        small: await this.qualityFor(sheets.small ?? sheets.large, SMALL.target),
      };
      large.push({ index: i, bytes: await this.encode(sheets.large, quality.large) });
      if (sheets.small) small.push({ index: picks.get(i) ?? 0, bytes: await this.encode(sheets.small, quality.small) });
    }
    onFrame(photos.length, photos.length);
    return {
      large: { count: large.length, parts: this.pack(large) },
      small: { count: small.length, parts: this.pack(small) },
      poster: new Blob([large[0].bytes], { type: "image/webp" }),
    };
  }

  /** One cut for all frames. Cutting each on its own would make her jump. */
  private async person(photos: Blob[]): Promise<Box | null> {
    let all: Box | null = null;
    for (const at of this.pick(photos.length, 9)) {
      const bitmap = await this.open(photos[at]);
      const box = this.shrinker.cutOut(bitmap);
      bitmap.close();
      if (!box) return null;
      if (!all) all = box;
      else {
        const x = Math.min(all.x, box.x);
        const y = Math.min(all.y, box.y);
        all = {
          x, y,
          width: Math.max(all.x + all.width, box.x + box.width) - x,
          height: Math.max(all.y + all.height, box.y + box.height) - y,
        };
      }
    }
    return all;
  }

  private pick(count: number, most: number): number[] {
    if (count <= most) return Array.from({ length: count }, (_, i) => i);
    return Array.from({ length: most }, (_, i) => Math.round((i * (count - 1)) / (most - 1)));
  }

  private pack(frames: ReelFrame[]): Uint8Array<ArrayBuffer>[] {
    const last = frames.length - 1;
    const isKey = ({ index }: ReelFrame) => index % KEY_STEP === 0 || index === last;
    const parts = [frames.filter(isKey)];
    let size = Infinity;
    // Every second frame first, then the ones between, so gaps close evenly.
    const rest = frames.filter((frame) => !isKey(frame));
    for (const frame of [...rest.filter(({ index }) => index % 2 === 0), ...rest.filter(({ index }) => index % 2)]) {
      if (size + frame.bytes.length > LARGEST_PART) {
        parts.push([]);
        size = 0;
      }
      parts[parts.length - 1].push(frame);
      size += frame.bytes.length;
    }
    return parts.map(packReel);
  }

  private async qualityFor(sheet: HTMLCanvasElement, target: number): Promise<number> {
    for (const quality of QUALITIES) {
      if ((await this.encode(sheet, quality)).length <= target) return quality;
    }
    return QUALITIES[QUALITIES.length - 1];
  }

  private async encode(sheet: HTMLCanvasElement, quality: number): Promise<Uint8Array<ArrayBuffer>> {
    const blob = await new Promise<Blob | null>((resolve) => sheet.toBlob(resolve, "image/webp", quality));
    if (blob?.type !== "image/webp") {
      throw new Error("This browser cannot save WebP pictures. Please use Chrome or Edge.");
    }
    return new Uint8Array(await blob.arrayBuffer());
  }

  private open(photo: Blob): Promise<ImageBitmap> {
    return this.opener.open(photo);
  }
}

