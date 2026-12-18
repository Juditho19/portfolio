import { describe, expect, it } from "vitest";
import { siteContent } from "@/modules/content/published";
import { SECTION_IDS } from "@/modules/content/schema";
import { contrast, DesignSheet } from "@/modules/design";
import type { ColorName } from "@/types";

const { design } = siteContent;
const names = Object.keys(design.colors) as ColorName[];
const withGround = (id: (typeof SECTION_IDS)[number], ground: ColorName) =>
  new DesignSheet({ ...design, sections: { ...design.sections, [id]: { ...design.sections[id], ground } } }).section(id);

describe("DesignSheet", () => {
  it.each(names)("keeps text readable when a section stands on %s", (name) => {
    const ground = design.colors[name];
    const services = withGround("services", name);
    // Olive is the hardest: neither text color reaches 5 on it.
    expect(contrast(ground, services["--text"])).toBeGreaterThan(4.5);
    expect(contrast(ground, services["--pop"])).toBeGreaterThan(3);
    expect(contrast(services["--pop"], services["--on-pop"])).toBeGreaterThan(4.5);
    const work = withGround("work", name);
    expect(contrast(ground, work["--glow"])).toBeGreaterThanOrEqual(3);
  });

  it("leaves the colors to the visitor's choice when set to automatic", () => {
    expect(new DesignSheet(design).section("services")).not.toHaveProperty("--ground");
  });

  it("offers Contact only grounds its light text can stand on", () => {
    for (const name of new DesignSheet(design).groundsFor("contact")) {
      expect(contrast(design.colors[name], design.colors.linen)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
