import published from "@/content/site.json";
import { ContentService } from "./ContentService";
import { siteSchema } from "./schema";

/** Checked when the site is built: a broken content file never goes live. */
export const siteContent = siteSchema.parse(published);

export const contentService = new ContentService(siteContent);
