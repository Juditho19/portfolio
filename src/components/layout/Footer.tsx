"use client";

import { edit, useSite } from "@/components/site/SiteContext";
import styles from "./layout.module.css";

export function Footer() {
  const { content } = useSite();
  const { name, role } = content.identity();
  return (
    <footer className={styles.footer}>
      <p {...edit("identity.name")}>{name}, {role}</p>
      <a href="#top" {...edit("copy.footer.top")}>{content.copy().footer.top}</a>
    </footer>
  );
}
