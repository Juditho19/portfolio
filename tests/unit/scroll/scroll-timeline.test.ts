import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ScrollTimeline } from "@/modules/scroll";

const VIEWPORT = 1000;
const DISTANCE = 2000;

const timelines: ScrollTimeline[] = [];

/** A track three screens tall, so progress 1 is two screens of scrolling. */
function setup(height = VIEWPORT + DISTANCE) {
  const track = document.createElement("section");
  let top = 0;
  track.getBoundingClientRect = () => ({ top, height }) as DOMRect;
  const scrollTo = (y: number) => {
    top = -y;
    window.dispatchEvent(new Event("scroll"));
  };
  const timeline = new ScrollTimeline(track);
  timelines.push(timeline);
  const seen: number[] = [];
  const unsubscribe = timeline.onProgress((progress) => seen.push(progress));
  return { timeline, seen, scrollTo, unsubscribe };
}

/** Long enough for any easing to settle. */
const settle = () => vi.advanceTimersByTime(3000);

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("innerHeight", VIEWPORT);
});

afterEach(() => {
  timelines.splice(0).forEach((timeline) => timeline.destroy());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("ScrollTimeline", () => {
  it.each([
    [0, 0],
    [500, 0.25],
    [1000, 0.5],
    [2000, 1],
  ])("scrolled %ipx reaches progress %f", (y, progress) => {
    const { seen, scrollTo } = setup();
    scrollTo(y);
    settle();
    expect(seen.at(-1)).toBeCloseTo(progress, 5);
  });

  it("rises while scrolling forward and falls while scrolling back", () => {
    const { seen, scrollTo } = setup();
    scrollTo(1500);
    settle();
    const forward = seen.splice(0);
    expect(forward).toEqual([...forward].sort((a, b) => a - b));
    expect(forward.at(-1)).toBeCloseTo(0.75, 5);

    scrollTo(200);
    settle();
    expect(seen).toEqual([...seen].sort((a, b) => b - a));
    expect(seen.at(-1)).toBeCloseTo(0.1, 5);
  });

  it("stays within 0 and 1 outside the track", () => {
    const { seen, scrollTo } = setup();
    scrollTo(9000);
    settle();
    expect(seen.at(-1)).toBe(1);
    scrollTo(-300);
    settle();
    expect(seen.at(-1)).toBe(0);
    expect(seen.every((value) => value >= 0 && value <= 1)).toBe(true);
  });

  it("copes with a track shorter than the screen", () => {
    const { seen, scrollTo } = setup(500);
    scrollTo(100);
    settle();
    expect(seen.every((value) => value === 0)).toBe(true);
  });

  it("goes idle once it has caught up", () => {
    const { scrollTo } = setup();
    scrollTo(1000);
    settle();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops telling a listener that unsubscribed", () => {
    const { seen, scrollTo, unsubscribe } = setup();
    unsubscribe();
    seen.length = 0;
    scrollTo(1000);
    settle();
    expect(seen).toEqual([]);
  });

  it("cancels its frame and its listeners when destroyed", () => {
    const { seen, scrollTo, timeline } = setup();
    scrollTo(1000);
    timeline.destroy();
    seen.length = 0;
    expect(vi.getTimerCount()).toBe(0);
    scrollTo(2000);
    window.dispatchEvent(new Event("resize"));
    expect(vi.getTimerCount()).toBe(0);
    settle();
    expect(seen).toEqual([]);
  });
});
