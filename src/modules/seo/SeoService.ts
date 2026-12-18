import type { Metadata, MetadataRoute } from "next";
import type { ContentService } from "@/modules/content";
import type { ContactLink } from "@/types";

/**
 * Builds search and sharing metadata. Owner: seo-agent (QL-2).
 * Uses name, role and contact links only: all other wording is still draft.
 */
export class SeoService {
  private readonly homeUrl: string;

  constructor(
    private readonly content: ContentService,
    baseUrl: string,
  ) {
    this.homeUrl = new URL("/", baseUrl).href;
  }

  metadata(): Metadata {
    const title = this.title();
    const description = this.description();
    return {
      metadataBase: new URL(this.homeUrl),
      title,
      description,
      alternates: { canonical: "/" },
      openGraph: {
        type: "website",
        url: "/",
        siteName: this.content.identity().name,
        title,
        description,
      },
      twitter: { card: "summary_large_image", title, description },
    };
  }

  title(): string {
    const { name, role } = this.content.identity();
    return `${name} | ${role}`;
  }

  /** Schema.org Person as JSON, safe to place inside a script tag. */
  personJsonLd(): string {
    const { name, role } = this.content.identity();
    const person = {
      "@context": "https://schema.org",
      "@type": "Person",
      name,
      jobTitle: role,
      url: this.homeUrl,
      email: this.hrefs("email")[0],
      sameAs: this.hrefs("github", "linkedin"),
    };
    return JSON.stringify(person).replace(/</g, "\\u003c");
  }

  sitemap(): MetadataRoute.Sitemap {
    return [{ url: this.homeUrl }];
  }

  robots(): MetadataRoute.Robots {
    return {
      rules: { userAgent: "*", allow: "/" },
      sitemap: new URL("/sitemap.xml", this.homeUrl).href,
    };
  }

  private description(): string {
    const { name, role } = this.content.identity();
    return `Portfolio of ${name}, ${role}.`;
  }

  private hrefs(...kinds: ContactLink["kind"][]): string[] {
    return this.content
      .contactLinks()
      .filter((link) => kinds.includes(link.kind))
      .map((link) => link.href);
  }
}
