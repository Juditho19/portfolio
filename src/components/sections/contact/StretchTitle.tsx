"use client";

import { useRef } from "react";
import { edit } from "@/components/site/SiteContext";
import { useMotion } from "@/components/shared/motion";
import { LetterField } from "@/modules/motion";
import styles from "./contact.module.css";

const RESTING = 92;

const stretch = (element: HTMLElement) =>
  new LetterField(element, [...element.querySelectorAll<HTMLElement>("[data-letter]")], RESTING);

/** Letters trade width with each other around the pointer. */
export function StretchTitle({ id, text }: { id: string; text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useMotion(ref, stretch);

  return (
    <h2 id={id} ref={ref} aria-label={text} className={styles.title} {...edit("copy.contact.title")}>
      {[...text].map((letter, i) => (
        <span key={i} aria-hidden="true" data-letter="" style={{ fontStretch: `${RESTING}%` }}>
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </h2>
  );
}
