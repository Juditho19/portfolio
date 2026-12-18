import { unzip } from "fflate";

const PICTURE = /\.(jpe?g|jfif|png|webp|avif|bmp|gif|hei[cf])$/i;
const ZIP = /\.zip$/i;
const LARGEST_ZIP = 400 * 1024 * 1024;
/** As many as the original portrait has. More would only make the site heavier. */
export const MOST_FRAMES = 97;
const FEWEST_FRAMES = 4;

/** Takes the pictures out of one or more zips and puts them in the order they were numbered. */
export class FrameBox {
  async open(files: File[]): Promise<Blob[]> {
    const byName = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });
    const boxes = await Promise.all(
      [...files].sort((a, b) => byName(a.name, b.name)).map((file) => this.contents(file)),
    );
    const all = boxes.flat();
    const names = new Set(all.map(({ name }) => name));
    // Two zips that both start at 1 follow each other; one long count is sorted as a whole.
    const sorted = names.size === all.length
      ? all.sort((a, b) => byName(a.name, b.name))
      : boxes.flatMap((box) => box.sort((a, b) => byName(a.name, b.name)));
    if (sorted.length < FEWEST_FRAMES) {
      throw new Error("No picture sequence was found. The ZIP needs at least 4 JPG, PNG or WebP frames.");
    }
    return this.thin(sorted).map(({ data }) => data);
  }

  /** For a zip that was chosen where one picture goes. */
  async first(zip: Blob): Promise<Blob> {
    const [picture] = (await this.contents(new File([zip], "pictures.zip")))
      .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
    if (!picture) throw new Error("There is no picture in this ZIP.");
    return picture.data;
  }

  private async contents(file: File): Promise<{ name: string; data: Blob }[]> {
    if (PICTURE.test(file.name)) return [{ name: file.name, data: file }];
    if (!ZIP.test(file.name)) {
      throw new Error("Please choose a .zip file, or the frames themselves. RAR and 7z files need to be made into a ZIP first.");
    }
    if (file.size > LARGEST_ZIP) throw new Error("This ZIP is larger than 400 MB. Make the frames smaller first.");
    const bytes = new Uint8Array(await file.arrayBuffer().catch(() => {
      throw new Error("This ZIP could not be read. If it is in OneDrive, make sure it is kept on this device.");
    }));
    return new Promise((resolve, reject) => {
      unzip(bytes, { filter: ({ name }) => this.isFrame(name) }, (error, entries) => {
        if (error) reject(new Error("This ZIP could not be opened. Try making it again."));
        else {
          resolve(Object.entries(entries).map(([path, data]) => ({
            name: path.split("/").at(-1) ?? path,
            data: new Blob([data as Uint8Array<ArrayBuffer>]),
          })));
        }
      });
    });
  }

  /** Macs add hidden copies of every file to a zip. */
  private isFrame(path: string): boolean {
    return PICTURE.test(path) && !path.startsWith("__MACOSX/") && !path.split("/").at(-1)?.startsWith(".");
  }

  private thin<T>(items: T[]): T[] {
    if (items.length <= MOST_FRAMES) return items;
    return Array.from({ length: MOST_FRAMES }, (_, i) => items[Math.round((i * (items.length - 1)) / (MOST_FRAMES - 1))]);
  }
}
