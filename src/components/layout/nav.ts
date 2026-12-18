import type { ContentService } from "@/modules/content";

export interface NavItem {
  label: string;
  href: string;
}

/** Follows the page: hidden sections drop out and the order is the same. */
export const navItems = (content: ContentService): NavItem[] => {
  const labels = content.copy().nav;
  return content
    .sections()
    .flatMap((id) => (id === "statement" ? [] : [{ label: labels[id], href: `#${id}` }]));
};
