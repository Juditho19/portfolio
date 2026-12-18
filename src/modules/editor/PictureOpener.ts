import { FrameBox } from "./FrameBox";

const DRAWING = 1600;

type Kind = "zip" | "heic" | "tiff" | "pdf" | "video" | "other";

const text = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));

/** Opens whatever she picks, iPhone photos and zips included, or says plainly why it cannot. */
export class PictureOpener {
  async open(file: Blob): Promise<ImageBitmap> {
    const head = await file
      .slice(0, 32)
      .arrayBuffer()
      .then((buffer) => new Uint8Array(buffer))
      .catch(() => {
        throw new Error(
          "This file could not be read. If it has a cloud icon in OneDrive, right-click it, choose \u201cAlways keep on this device\u201d and try again.",
        );
      });
    if (!head.length) throw new Error("This file is empty.");

    // The content decides, because files often carry the wrong ending.
    const kind = this.kind(head);
    if (kind === "zip") return this.open(await new FrameBox().first(file));
    if (kind === "heic") return this.heic(file);
    if (kind === "tiff") throw new Error("This is a TIFF. Please save it as JPG or PNG first.");
    if (kind === "pdf") throw new Error("This is a PDF. Please save the page as a picture first.");
    if (kind === "video") throw new Error("This is a video. Please choose a photo.");
    return createImageBitmap(file).catch(() => this.drawn(file));
  }

  private kind(head: Uint8Array): Kind {
    if (text(head, 0, 2) === "PK") return "zip";
    if (text(head, 0, 4) === "%PDF") return "pdf";
    if (["II*\0", "MM\0*"].includes(text(head, 0, 4))) return "tiff";
    if (text(head, 4, 8) === "ftyp") {
      const brand = text(head, 8, 12);
      if (/^(hei|hev|mif1|msf1)/.test(brand)) return text(head, 16, 32).includes("avif") ? "other" : "heic";
      return brand.startsWith("avi") ? "other" : "video";
    }
    if (head[0] === 0x1a && head[1] === 0x45) return "video";
    return "other";
  }

  /** Fetched only when an iPhone photo turns up. */
  private async heic(file: Blob): Promise<ImageBitmap> {
    const { heicTo } = await import("heic-to");
    return heicTo({ blob: file, type: "bitmap" }).catch(() => {
      throw new Error("This iPhone photo could not be opened. Please save it as JPG first.");
    });
  }

  /** Some pictures, SVG among them, only open as an image element. */
  private async drawn(file: Blob): Promise<ImageBitmap> {
    const isSvg = /<svg/i.test(await file.slice(0, 2000).text());
    const url = URL.createObjectURL(isSvg ? new Blob([file], { type: "image/svg+xml" }) : file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      // A drawing has no size of its own in pixels, so it is drawn large enough to stay sharp.
      const scale = isSvg ? DRAWING / Math.max(image.naturalWidth, image.naturalHeight) : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      return await createImageBitmap(canvas);
    } catch {
      throw new Error("This file could not be opened as a picture. Please use a JPG, PNG, WebP or iPhone photo.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
