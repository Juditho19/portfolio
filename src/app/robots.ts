import type { MetadataRoute } from "next";
import { seoService } from "@/modules/seo";

export default function robots(): MetadataRoute.Robots {
  return seoService.robots();
}
