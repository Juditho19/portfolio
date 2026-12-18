"use client";

import { ButtonLink } from "@/components/shared/ButtonLink";
import { SmileCanvas } from "@/components/shared/SmileCanvas";
import { edit, useSite } from "@/components/site/SiteContext";
import type { Swatch } from "@/types";
import styles from "./contact.module.css";
import { CopyEmail } from "./CopyEmail";
import { StretchTitle } from "./StretchTitle";
import { TopicPicker } from "./TopicPicker";

const PORTRAIT: Swatch[] = [{ ground: "transparent", ink: "transparent" }];

export function ContactSection() {
  const { content } = useSite();
  const copy = content.copy().contact;
  const email = content.contactHref("email");
  const address = email?.replace(/^mailto:/i, "");

  return (
    <section id="contact" aria-labelledby="contact-title" className={styles.section}>
      <SmileCanvas
        swatches={PORTRAIT}
        size="desktop"
        label="Judith in her straw hat, smiling as the pointer comes closer"
        className={styles.portrait}
      />
      <div className={styles.words}>
        {/* A new title gets new letters, so the stretching finds them all. */}
        <StretchTitle key={copy.title} id="contact-title" text={copy.title} />
        <p className={styles.intro} {...edit("copy.contact.intro")}>{copy.intro}</p>
        {email && address ? (
          <div className={styles.email} {...edit("contactLinks")}>
            <a href={email}>{address}</a>
            <CopyEmail address={address} />
          </div>
        ) : null}
        <div className={styles.links}>
          {content
            .contactLinks()
            .map((link, i) =>
              link.kind === "linkedin" || link.kind === "github" ? (
                <ButtonLink key={i} href={link.href} variant="outline" external arrow {...edit(`contactLinks.${i}.href`)}>
                  {link.label}
                </ButtonLink>
              ) : null,
            )}
        </div>
        {content.testimonials().map((item) => (
          <blockquote key={item.path} className={styles.quote} {...edit(`${item.path}.quote`)}>
            <p>{item.quote}</p>
            <footer>{[item.name, item.role].filter(Boolean).join(", ")}</footer>
          </blockquote>
        ))}
      </div>
      <TopicPicker />
    </section>
  );
}
