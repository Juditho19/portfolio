import { describe, expect, it } from "vitest";
import { siteContent } from "@/modules/content/published";
import { ContentService } from "@/modules/content";
import { SeoService, ShareImageAssets } from "@/modules/seo";

const contentHref = (kind: string) =>
  siteContent.contactLinks.find((link) => link.kind === kind)?.href;

const { name, role } = siteContent.identity;
/** Worst case for leaks: a content service that exposes drafts. */
const content = new ContentService(siteContent, true);
const seo = new SeoService(content, "https://example.com");

describe("SeoService", () => {
  it("describes the person with approved contact details", () => {
    const person = JSON.parse(seo.personJsonLd());
    expect(person).toEqual({
      "@context": "https://schema.org",
      "@type": "Person",
      name,
      jobTitle: role,
      url: "https://example.com/",
      email: contentHref("email"),
      sameAs: [
        contentHref("github"),
        contentHref("linkedin"),
      ],
    });
  });

  it("cannot close the script tag it is placed in", () => {
    const hostile = new ContentService(
      { ...siteContent, identity: { name: "</script>", role, tagline: "" } },
      false,
    );
    const json = new SeoService(hostile, "https://example.com").personJsonLd();
    expect(json).not.toContain("<");
    expect(JSON.parse(json).name).toBe("</script>");
  });

  it("puts nothing hidden in the metadata", () => {
    const output = JSON.stringify(seo.metadata()) + seo.personJsonLd();
    const hidden = [...siteContent.projects, ...siteContent.services]
      .filter((item) => item.status !== "approved")
      .map((item) => item.title);
    expect(hidden.filter((text) => output.includes(text))).toEqual([]);
  });

  it("uses absolute addresses on the given domain", () => {
    expect(String(seo.metadata().metadataBase)).toBe("https://example.com/");
    expect(seo.sitemap()).toEqual([{ url: "https://example.com/" }]);
    expect(seo.robots().sitemap).toBe("https://example.com/sitemap.xml");
  });
});

describe("ShareImageAssets", () => {
  const assets = new ShareImageAssets(process.cwd());

  it("reads the brand colors from the design tokens", async () => {
    const { navy, linen, beige } = await assets.colors(
      "navy",
      "linen",
      "beige",
    );
    for (const color of [navy, linen, beige]) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("fails clearly when a color token is missing", async () => {
    await expect(assets.colors("missing")).rejects.toThrow("--color-missing");
  });

  it("supplies a TrueType font", async () => {
    expect((await assets.font()).readUInt32BE(0)).toBe(0x00010000);
  });
});
