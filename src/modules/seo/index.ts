import { contentService } from "@/modules/content/published";
import { SeoService } from "./SeoService";
import { ShareImageAssets } from "./ShareImageAssets";

export { SeoService, ShareImageAssets };

/** Vercel names the live address itself. NEXT_PUBLIC_SITE_URL wins, for a domain of her own. */
const onVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const baseUrl =
  process.env.NEXT_PUBLIC_SITE_URL || (onVercel ? `https://${onVercel}` : "http://localhost:3000");

export const seoService = new SeoService(contentService, baseUrl);

export const shareImageAssets = new ShareImageAssets(process.cwd());
