import type { Metadata } from "next";
import type { ReactNode } from "react";
import { seoService } from "@/modules/seo";
import "./globals.css";

export const metadata: Metadata = seoService.metadata();

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: seoService.personJsonLd() }}
        />
        {children}
      </body>
    </html>
  );
}
