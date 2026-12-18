"use client";

import { edit, useSite } from "@/components/site/SiteContext";
import { NextCard, ProjectCard } from "./ProjectCard";
import styles from "./work.module.css";

/** One glass card per visible project, websites and apps first, and an open place for the next one. */
export function WorkSection() {
  const { content } = useSite();
  const projects = content.projects();
  const builds = projects.filter((project) => project.kind === "build");
  const others = projects.filter((project) => project.kind !== "build");

  return (
    <section id="work" aria-labelledby="work-title" className={styles.section}>
      <div className={styles.backdrop}>
        <h2 id="work-title" className={styles.title} {...edit("copy.work.title")}>
          {content.copy().work.title}
        </h2>
      </div>
      <ul className={styles.grid} data-single={builds.length === 1}>
        {[...builds, ...others].map((project) => (
          <ProjectCard key={project.slug} project={project} />
        ))}
        <NextCard />
      </ul>
    </section>
  );
}
