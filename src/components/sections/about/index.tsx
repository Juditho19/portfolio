"use client";

import { useMemo } from "react";
import { SmileCanvas } from "@/components/shared/SmileCanvas";
import { edit, editPicture, useSite } from "@/components/site/SiteContext";
import type { Swatch } from "@/types";
import styles from "./about.module.css";

export function AboutSection() {
  const { content } = useSite();
  const about = content.about();
  const copy = content.copy().about;
  const { sand, night } = content.design().colors;
  const portrait = useMemo<Swatch[]>(() => [{ ground: sand, ink: night }], [sand, night]);

  return (
    <section id="about" aria-labelledby="about-title" className={styles.section}>
      <figure className={styles.picture} {...editPicture("about.photo")}>
        {about.photo ? (
          // Her own upload, already small: the image service would add nothing.
          // eslint-disable-next-line @next/next/no-img-element
          <img {...about.photo} alt={about.photo.alt} loading="lazy" className={styles.photo} />
        ) : (
          <>
            <SmileCanvas
              swatches={portrait}
              label="Judith in her straw hat, smiling as the pointer moves"
              className={styles.canvas}
            />
            <figcaption {...edit("copy.about.play")}>{copy.play}</figcaption>
          </>
        )}
      </figure>
      <div className={styles.words}>
        <h2 id="about-title" {...edit("copy.about.title")}>{copy.title}</h2>
        {about.bio.map((paragraph, i) => (
          <p key={i} className={i ? undefined : styles.lead} {...edit("about.bio")}>{paragraph}</p>
        ))}
        <dl className={styles.facts} {...edit("about.facts")}>
          {about.facts.map((fact, i) => (
            <div key={i}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
          {about.skills.length ? (
            <div {...edit("about.skills")}>
              <dt>{copy.skillsLabel}</dt>
              <dd>{about.skills.join(", ")}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    </section>
  );
}
