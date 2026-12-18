import type { MetadataRoute } from "next";
import { seoService } from "@/modules/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return seoService.sitemap();
}
