import type { ReactNode } from "react";

export interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: "solid" | "outline";
  /** Opens in a new tab with a safe rel and an announced label. */
  external?: boolean;
  /** Where this text lives in site.json. */
  "data-edit"?: string;
  /** Round arrow at the end of the button. */
  arrow?: boolean;
}

export type ThemeName = "beige" | "navy" | "olive" | "terracotta" | "charcoal";
