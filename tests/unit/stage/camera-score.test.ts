import { describe, expect, it } from "vitest";
import { siteContent } from "@/modules/content/published";
import { CameraScore, TALL, WIDE } from "@/modules/stage/CameraScore";
import { GLYPHS } from "@/modules/stage/glyphs";

describe.each([["wide", WIDE], ["tall", TALL]])("CameraScore on %s screens", (_, path) => {
  const score = new CameraScore(path);

  it("opens on the first pose and ends on the last", () => {
    expect(score.at(0)).toMatchObject({ ...path.from, smile: 0 });
    expect(score.at(1)).toMatchObject({ ...path.to, smile: 1 });
  });

  it("brings her closer and opens her smile without ever stepping back", () => {
    let before = score.at(0);
    for (let p = 0.01; p <= 1; p += 0.01) {
      const now = score.at(p);
      expect(now.portraitHeight).toBeGreaterThanOrEqual(before.portraitHeight);
      expect(now.smile).toBeGreaterThanOrEqual(before.smile);
      expect(now.portraitHeight - before.portraitHeight).toBeLessThan(0.05);
      before = now;
    }
  });
});

it("every letter of the hero name has an outline", () => {
  for (const letter of siteContent.heroLines.join("")) {
    expect(GLYPHS[letter], letter).toBeDefined();
  }
});
