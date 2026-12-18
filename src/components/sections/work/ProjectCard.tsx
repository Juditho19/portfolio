"use client";

import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import { ButtonLink } from "@/components/shared/ButtonLink";
import { useMotion } from "@/components/shared/motion";
import { edit, editPicture, useSite } from "@/components/site/SiteContext";
import type { Placed } from "@/modules/content";
import { PointerTilt } from "@/modules/motion";
import { ViewProgress } from "@/modules/scroll";
import type { Project } from "@/types";
import styles from "./work.module.css";

const tilt = (element: HTMLElement) => new PointerTilt(element);
const pass = (element: HTMLElement) => new ViewProgress(element);

/** Tilts toward the pointer, catches its light and pages through the project's screens. */
export function ProjectCard({ project }: { project: Placed<Project> }) {
  const ref = useRef<HTMLLIElement>(null);
  useMotion(ref, tilt);
  useMotion(ref, pass);
  const copy = useSite().content.copy().work;
  const { title, summary, role, stack, screens, kind, path } = project;
  const links = [
    { href: project.liveUrl, label: copy.visit, place: "liveUrl" },
    { href: project.codeUrl, label: copy.code, place: "codeUrl" },
    { href: project.postUrl, label: copy.post, place: "postUrl" },
  ].filter((link) => link.href);

  return (
    <li ref={ref} className={styles.slot} data-kind={kind} data-screens={screens.length > 0}>
      <article className={styles.card}>
        {screens.length ? (
          <div className={styles.screens} {...editPicture(`${path}.screens`)} style={{ "--last": screens.length - 1 } as CSSProperties}>
            {screens.map((screen, i) => (
              <Image
                key={`${i}-${screen.src.slice(0, 80)}`}
                {...screen}
                alt={screen.alt}
                unoptimized={screen.src.startsWith("data:")}
                sizes="(min-width: 60rem) 60vw, 92vw"
                style={{ "--i": i } as CSSProperties}
              />
            ))}
          </div>
        ) : null}
        <div className={styles.words}>
          {role ? <p className={styles.role} {...edit(`${path}.role`)}>{role}</p> : null}
          <h3 {...edit(`${path}.title`)}>{title}</h3>
          <p {...edit(`${path}.summary`)}>{summary}</p>
          {stack.length ? <p className={styles.role} {...edit(`${path}.stack`)}>{stack.join(", ")}</p> : null}
          <div className={styles.links}>
            {links.map((link, i) => (
              <ButtonLink key={link.label} href={link.href} {...edit(`${path}.${link.place}`)} variant={i ? "outline" : "solid"} external arrow>
                {link.label}
                <span className="sr-only">: {title}</span>
              </ButtonLink>
            ))}
          </div>
        </div>
      </article>
    </li>
  );
}

/** Always last, so the grid looks finished with any number of projects. */
export function NextCard() {
  const copy = useSite().content.copy().work;
  const ref = useRef<HTMLLIElement>(null);
  useMotion(ref, tilt);
  return (
    <li ref={ref} className={styles.slot} data-kind="community">
      <div className={`${styles.card} ${styles.next}`}>
        <svg aria-hidden="true" viewBox="0 0 60 60" className={styles.plus}>
          <path d="M30 4v52M4 30h52" stroke="currentColor" strokeWidth="8" />
        </svg>
        <div className={styles.words}>
          <h3 {...edit("copy.work.nextTitle")}>{copy.nextTitle}</h3>
          <p {...edit("copy.work.nextText")}>{copy.nextText}</p>
          <div className={styles.links}>
            <ButtonLink href="#contact" arrow {...edit("copy.work.nextAction")}>{copy.nextAction}</ButtonLink>
          </div>
        </div>
      </div>
    </li>
  );
}
