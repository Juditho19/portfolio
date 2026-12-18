import type { SectionId, SiteContent, Status } from "@/types";

/** An item together with its place in site.json, so the editor can find it. */
export type Placed<T> = T & { path: string };

/** Answers what the page should show. Hides everything that is not approved. */
export class ContentService {
  constructor(
    private readonly content: SiteContent,
    private readonly showUnapproved = false,
  ) {}

  identity() {
    return this.content.identity;
  }

  heroLines() {
    return this.content.heroLines;
  }

  copy() {
    return this.content.copy;
  }

  projects() {
    return this.visible("projects", this.content.projects);
  }

  about() {
    return this.content.about;
  }

  services() {
    return this.visible("services", this.content.services);
  }

  testimonials() {
    return this.visible("testimonials", this.content.testimonials);
  }

  portraits() {
    return this.content.portraits;
  }

  dialScreens() {
    return this.content.dialScreens;
  }

  contactLinks() {
    return this.content.contactLinks;
  }

  contactHref(kind: SiteContent["contactLinks"][number]["kind"]): string | undefined {
    return this.content.contactLinks.find((link) => link.kind === kind)?.href;
  }

  credit() {
    return this.content.credit;
  }

  bookingUrl() {
    return this.content.bookingUrl;
  }

  design() {
    return this.content.design;
  }

  /** Sections in the order Judith chose. One without anything to show is left out. */
  sections(): SectionId[] {
    const empty: Partial<Record<SectionId, boolean>> = {
      work: !this.projects().length,
      services: !this.services().length,
    };
    return this.content.sections
      .filter((section) => !section.hidden && !empty[section.id])
      .map((section) => section.id);
  }

  private visible<T extends { status: Status }>(name: string, items: T[]): Placed<T>[] {
    return items
      .map((item, i) => ({ ...item, path: `${name}.${i}` }))
      .filter((item) => this.showUnapproved || item.status === "approved");
  }
}
