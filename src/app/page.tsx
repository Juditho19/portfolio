import { SitePage } from "@/components/site/SitePage";
import { siteContent } from "@/modules/content/published";

export default function HomePage() {
  return <SitePage published={siteContent} />;
}
