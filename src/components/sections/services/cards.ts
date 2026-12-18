import type { ColorName, Picture } from "@/types";

const frame = (number: number) => `/frames/mobile/${String(number).padStart(3, "0")}.webp`;

export type DialCard =
  | { kind: "portrait"; still: string; smile: string; ground: ColorName; path: string }
  | { kind: "screen"; picture: Picture; ground?: ColorName; path: string };

/** still, smiling, ground: two portraits around each screen. */
const PORTRAITS: [number, number, ColorName][] = [
  [1, 30, "navy"], [12, 44, "terracotta"],
  [18, 36, "sand"], [24, 49, "olive"],
  [30, 40, "terracotta"], [6, 46, "navy"],
];

/** Three cards for each service; the middle one of each three comes to the top. */
export const dialCards = (screens: Picture[], own: (Picture | null)[], services: number): DialCard[] =>
  Array.from({ length: services }, (_, service) => {
    const at = service % screens.length;
    const portrait = (index: number): DialCard => {
      const [still, smile, ground] = PORTRAITS[index];
      const path = `portraits.dial.${index}`;
      const picture = own[index];
      if (picture) return { kind: "screen", picture, ground, path };
      return { kind: "portrait", still: frame(still), smile: frame(smile), ground, path };
    };
    return [
      portrait(at * 2),
      { kind: "screen" as const, picture: screens[at], path: `dialScreens.${at}` },
      portrait(at * 2 + 1),
    ];
  }).flat();
