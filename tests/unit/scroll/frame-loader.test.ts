import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FrameLoader } from "@/modules/scroll";
import type { FrameSet } from "@/types";

const SET: FrameSet = {
  count: 40,
  width: 10,
  height: 20,
  pattern: "/frames/test/{n}.webp",
};

/** Stands in for the browser's Image; the test decides when each one arrives. */
class FakeImage {
  static all: FakeImage[] = [];
  src = "";
  decoding = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  settled = false;

  constructor() {
    FakeImage.all.push(this);
  }

  removeAttribute() {
    this.src = "";
  }

  get number() {
    return Number(this.src.match(/(\d+)\.webp$/)?.[1]);
  }
}

const waiting = () => FakeImage.all.filter((image) => !image.settled && image.src);

const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};

async function settle(images: FakeImage[], outcome: "onload" | "onerror") {
  for (const image of images) {
    image.settled = true;
    image[outcome]?.();
  }
  await flush();
}

/** Finishes downloads until none is waiting. */
async function settleAll(fails: (number: number) => boolean = () => false) {
  while (waiting().length > 0) {
    const batch = waiting();
    await settle(batch.filter((image) => fails(image.number)), "onerror");
    await settle(batch.filter((image) => !fails(image.number)), "onload");
  }
}

const numberOf = (frame: CanvasImageSource | null) =>
  (frame as unknown as FakeImage | null)?.number;

beforeEach(() => {
  FakeImage.all = [];
  vi.stubGlobal("Image", FakeImage);
});

afterEach(() => vi.unstubAllGlobals());

describe("FrameLoader", () => {
  it("has no frame before anything is loaded", () => {
    const loader = new FrameLoader();
    expect(loader.nearest(0)).toBeNull();
    void loader.load(SET);
    expect(loader.nearest(0)).toBeNull();
  });

  it("is ready after the key frames, then loads every frame exactly once", async () => {
    const loader = new FrameLoader();
    let ready = false;
    const loading = loader.load(SET).then(() => {
      ready = true;
    });

    expect(ready).toBe(false);
    while (!ready) {
      expect(waiting().length).toBeGreaterThan(0);
      await settle(waiting(), "onload");
    }
    await loading;
    const settled = FakeImage.all.filter((image) => image.settled);
    expect(settled.length).toBeLessThan(SET.count);

    await settleAll();
    const requested = FakeImage.all.map((image) => image.src).sort();
    const expected = Array.from(
      { length: SET.count },
      (_, i) => `/frames/test/${String(i + 1).padStart(3, "0")}.webp`,
    );
    expect(requested).toEqual(expected);
  });

  it("maps the zero-based index to the one-based file", async () => {
    const loader = new FrameLoader();
    void loader.load(SET);
    await settleAll();
    expect(numberOf(loader.nearest(0))).toBe(1);
    expect(numberOf(loader.nearest(20))).toBe(21);
    expect(numberOf(loader.nearest(39))).toBe(40);
  });

  it("covers a missing frame with its closest neighbor", async () => {
    const loader = new FrameLoader();
    const loading = loader.load(SET);
    await settleAll((number) => number >= 10 && number <= 14);
    await loading;
    expect(numberOf(loader.nearest(9))).toBe(9);
    expect(numberOf(loader.nearest(13))).toBe(15);
  });

  it("announces each frame that arrives", async () => {
    const arrived = vi.fn();
    void new FrameLoader(arrived).load(SET);
    await settleAll();
    expect(arrived).toHaveBeenCalledTimes(SET.count);
  });

  it("rejects when no key frame can be loaded", async () => {
    const loading = new FrameLoader().load(SET);
    const rejected = expect(loading).rejects.toThrow();
    await settleAll(() => true);
    await rejected;
  });

  it("stops downloading and lets go of its frames when destroyed", async () => {
    const arrived = vi.fn();
    const loader = new FrameLoader(arrived);
    void loader.load(SET);
    await settle(waiting().slice(0, 1), "onload");
    const inFlight = waiting();
    const started = FakeImage.all.length;
    arrived.mockClear();

    loader.destroy();
    expect(inFlight.every((image) => image.src === "")).toBe(true);
    await settle(inFlight, "onload");
    expect(FakeImage.all).toHaveLength(started);
    expect(arrived).not.toHaveBeenCalled();
    expect(loader.nearest(0)).toBeNull();
  });
});
