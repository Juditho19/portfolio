"use client";

import { useState, type ComponentType, type CSSProperties } from "react";
import { EditorGate } from "@/components/editor/EditorGate";
import { Hero } from "@/components/hero";
import { Footer, Header } from "@/components/layout";
import { AboutSection } from "@/components/sections/about";
import { ContactSection } from "@/components/sections/contact";
import { ServicesSection } from "@/components/sections/services";
import { WorkSection } from "@/components/sections/work";
import { Statement } from "@/components/statement";
import type { SectionId, SiteContent } from "@/types";
import { SiteProvider, useSite } from "./SiteContext";

const SECTIONS: Record<SectionId, ComponentType> = {
  statement: Statement,
  work: WorkSection,
  about: AboutSection,
  services: ServicesSection,
  contact: ContactSection,
};

/** Shows the published content, or the draft while Judith is editing. */
export function SitePage({ published }: { published: SiteContent }) {
  const [draft, setDraft] = useState<SiteContent | null>(null);

  return (
    <SiteProvider site={draft ?? published}>
      <Page />
      <EditorGate published={published} onDraft={setDraft} />
    </SiteProvider>
  );
}

function Page() {
  const { content, design } = useSite();
  return (
    <>
      {/* On the root, so the page ground and the rem size follow her choices too. */}
      <style>{`:root{${Object.entries(design.page())
        .map(([name, value]) => `${name}:${value}`)
        .join(";")}}`}</style>
      <Header />
      <main id="main">
        <Hero />
        {content.sections().map((id) => {
          const Section = SECTIONS[id];
          return (
            <div key={id} style={design.section(id) as CSSProperties}>
              <Section />
            </div>
          );
        })}
      </main>
      <Footer />
    </>
  );
}
