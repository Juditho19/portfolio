const channels = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));

const luminance = (hex: string) => {
  const [r, g, b] = channels(hex)
    .map((value) => value / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG contrast, 1 to 21. */
export const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/** The candidate that stands out most. */
export const mostReadable = (ground: string, candidates: string[]) =>
  candidates.reduce((best, next) => (contrast(ground, next) > contrast(ground, best) ? next : best));

/** The first candidate that is readable enough, or the one that comes closest. */
export const firstReadable = (ground: string, candidates: string[], least: number) =>
  candidates.find((color) => contrast(ground, color) >= least) ?? mostReadable(ground, candidates);

export const mix = (from: string, to: string, share: number) => {
  const end = channels(to);
  return `#${channels(from)
    .map((value, i) => Math.round(value + (end[i] - value) * share).toString(16).padStart(2, "0"))
    .join("")}`;
};
