"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { ContentService } from "@/modules/content";
import { DesignSheet } from "@/modules/design";
import type { SiteContent } from "@/types";

export interface Site {
  content: ContentService;
  design: DesignSheet;
}

const SiteContext = createContext<Site | null>(null);

/** Gives every part of the page the same content: the published one, or Judith's draft. */
export function SiteProvider({ site, children }: { site: SiteContent; children: ReactNode }) {
  const value = useMemo<Site>(
    () => ({ content: new ContentService(site), design: new DesignSheet(site.design) }),
    [site],
  );
  return <SiteContext value={value}>{children}</SiteContext>;
}

export function useSite(): Site {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite needs a SiteProvider above it");
  return site;
}

/** Marks an element with its place in site.json, so a click on it opens the right field. */
export const edit = (path: string) => ({ "data-edit": path });

/** The same for a picture, which also gets a "Change picture" label while editing. */
export const editPicture = (path: string) => ({ "data-edit": path, "data-picture": "" });
