"use client";

import { useMemo } from "react";
import { useSite } from "@/components/site/SiteContext";
import styles from "./layout.module.css";
import { MobileMenu } from "./MobileMenu";
import { navItems } from "./nav";
import { NavPill } from "./NavPill";

export function Header() {
  const { content } = useSite();
  const { name } = content.identity();
  const items = useMemo(() => navItems(content), [content]);
  return (
    <>
      <a href="#main" className={styles.skip}>Skip to content</a>
      <header className={styles.header}>
        <NavPill name={name} items={items} />
        <MobileMenu name={name} items={items} contactLinks={content.contactLinks()} />
      </header>
    </>
  );
}
