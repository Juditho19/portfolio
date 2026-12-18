import { describe, expect, it } from "vitest";
import { openReel, packReel } from "@/modules/storage/reel";

const webp = (size: number) => {
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode("RIFF0000WEBP"));
  return bytes;
};

describe("reel", () => {
  const file = packReel([{ index: 0, bytes: webp(20) }, { index: 16, bytes: webp(33) }]);

  it("gives back the frames it was packed with", () => {
    expect(openReel(file).map(({ index, bytes }) => [index, bytes.length])).toEqual([[0, 20], [16, 33]]);
  });

  it("refuses anything that is not a complete reel of WebP frames", () => {
    expect(() => openReel(file.slice(0, -1))).toThrow();
    expect(() => openReel(new Uint8Array([...file, 1]))).toThrow();
    expect(() => openReel(packReel([{ index: 0, bytes: new Uint8Array(40) }]))).toThrow();
    expect(() => openReel(new TextEncoder().encode("<script>alert(1)</script>"))).toThrow();
    expect(() => openReel(new Uint8Array())).toThrow();
  });
});
