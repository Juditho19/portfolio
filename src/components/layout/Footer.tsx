"use client";

import { ButtonLink } from "@/components/shared/ButtonLink";
import { edit, useSite } from "@/components/site/SiteContext";
import styles from "./layout.module.css";

export function Footer() {
  const { content } = useSite();
  const { name, role } = content.identity();
  const credit = content.credit();
  return (
    <footer className={styles.footer}>
      <p {...edit("identity.name")}>{name}, {role}</p>
      {credit.name ? (
        <div className={styles.credit}>
          {credit.label ? <p {...edit("credit.label")}>{credit.label}</p> : null}
          <ButtonLink href={credit.href} external arrow {...edit("credit.name")}>{credit.name}</ButtonLink>
        </div>
      ) : null}
      <a className={styles.top} href="#top" {...edit("copy.footer.top")}>{content.copy().footer.top}</a>
    </footer>
  );
}
