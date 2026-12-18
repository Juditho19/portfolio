import { describe, expect, it } from "vitest";
import { ContentService } from "@/modules/content";
import { siteContent } from "@/modules/content/published";
import { siteSchema } from "@/modules/content/schema";
import { write } from "@/modules/editor";

describe("ContentService", () => {
  const hideFirst = write(siteContent, "projects.0.status", "draft");

  it("shows only approved items, and remembers where each one lives", () => {
    const live = new ContentService(hideFirst).projects();
    expect(live.every((project) => project.status === "approved")).toBe(true);
    expect(live[0].path).toBe("projects.1");
    expect(new ContentService(hideFirst, true).projects()).toHaveLength(siteContent.projects.length);
  });

  it("keeps the chosen order and leaves out hidden and empty sections", () => {
    const changed = {
      ...siteContent,
      services: [],
      sections: [...siteContent.sections].reverse().map((item) => ({ ...item, hidden: item.id === "about" })),
    };
    expect(new ContentService(changed).sections()).toEqual(
      [...siteContent.sections].reverse().map(({ id }) => id).filter((id) => id !== "about" && id !== "services"),
    );
  });
});

describe("the rules for site.json", () => {
  const accepts = (path: string, value: unknown) => siteSchema.safeParse(write(siteContent, path, value)).success;

  it("accepts what is published now", () => {
    expect(siteSchema.safeParse(siteContent).success).toBe(true);
  });

  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,hi", "//evil.example", "just words"])(
    "refuses the link %s",
    (link) => expect(accepts("bookingUrl", link)).toBe(false),
  );

  it.each(["https://example.com/a?b=c", "mailto:a@b.co", "tel:+234 704", "#work"])("accepts the link %s", (link) =>
    expect(accepts("bookingUrl", link)).toBe(true),
  );

  it("refuses pictures from elsewhere, odd colors and letters without a drawing", () => {
    expect(accepts("dialScreens.0.src", "https://evil.example/a.webp")).toBe(false);
    expect(accepts("design.colors.navy", "red;}body{display:none")).toBe(false);
    expect(accepts("heroLines.0", "JUDITH!")).toBe(false);
    expect(accepts("sections.0.id", "contact")).toBe(false);
  });
});
