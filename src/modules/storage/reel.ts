/**
 * A reel is one file with many small WebP frames, so a whole moving portrait
 * is a handful of downloads and not a hundred. Layout: the length of the index
 * (4 bytes), the index as JSON [[frame, bytes], ...], then the frames.
 */
export interface ReelFrame {
  /** Zero-based place in the sequence. */
  index: number;
  bytes: Uint8Array<ArrayBuffer>;
}

const LONGEST_INDEX = 8192;

const isWebp = (bytes: Uint8Array) =>
  String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP";

export function packReel(frames: ReelFrame[]): Uint8Array<ArrayBuffer> {
  const index = new TextEncoder().encode(JSON.stringify(frames.map((frame) => [frame.index, frame.bytes.length])));
  const total = frames.reduce((sum, frame) => sum + frame.bytes.length, 4 + index.length);
  const file = new Uint8Array(total);
  new DataView(file.buffer).setUint32(0, index.length, true);
  file.set(index, 4);
  let at = 4 + index.length;
  for (const { bytes } of frames) {
    file.set(bytes, at);
    at += bytes.length;
  }
  return file;
}

/** Throws if the file is anything but a complete reel. */
export function openReel(file: Uint8Array<ArrayBuffer>): ReelFrame[] {
  const broken = () => new Error("This is not a reel");
  if (file.length < 8) throw broken();
  const length = new DataView(file.buffer, file.byteOffset).getUint32(0, true);
  if (length > LONGEST_INDEX || length > file.length - 4) throw broken();
  const index: unknown = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + length)));
  if (!Array.isArray(index) || !index.length) throw broken();
  let at = 4 + length;
  const frames = index.map((entry: unknown) => {
    const [frame, size] = Array.isArray(entry) ? (entry as unknown[]) : [];
    if (!Number.isInteger(frame) || !Number.isInteger(size) || (frame as number) < 0 || (size as number) < 12) throw broken();
    const bytes = file.subarray(at, at + (size as number));
    at += size as number;
    if (bytes.length !== size || !isWebp(bytes)) throw broken();
    return { index: frame as number, bytes };
  });
  if (at !== file.length) throw broken();
  return frames;
}
