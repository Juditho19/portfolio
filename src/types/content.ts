import type { SiteContent } from "@/modules/content/schema";

export type { SiteContent };

/** Only "approved" content is shown on the live site. */
export type Status = SiteContent["projects"][number]["status"];
export type Project = SiteContent["projects"][number];
export type Picture = Project["screens"][number];
export type Service = SiteContent["services"][number];
export type Testimonial = SiteContent["testimonials"][number];
export type ContactLink = SiteContent["contactLinks"][number];
export type SiteCopy = SiteContent["copy"];
export type Design = SiteContent["design"];
export type Portraits = SiteContent["portraits"];
export type HeroReel = NonNullable<Portraits["heroReel"]>;
export type ColorName = keyof Design["colors"];
export type SectionId = SiteContent["sections"][number]["id"];
