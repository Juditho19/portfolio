"use client";

import { useEffect, useRef, useState } from "react";
import { useMotion } from "@/components/shared/motion";
import { edit, useSite } from "@/components/site/SiteContext";
import { ViewProgress } from "@/modules/scroll";
import { ThemePainter } from "@/modules/theme";
import type { ThemeName } from "@/types";
import styles from "./statement.module.css";

const SWATCHES: { theme: ThemeName; label: string; color: string }[] = [
  { theme: "beige", label: "Beige", color: "var(--color-beige)" },
  { theme: "navy", label: "Navy", color: "var(--color-navy)" },
  { theme: "olive", label: "Olive", color: "var(--color-olive)" },
  { theme: "terracotta", label: "Terracotta", color: "var(--color-terracotta)" },
  { theme: "charcoal", label: "Charcoal", color: "var(--color-charcoal-soft)" },
];

const follow = (element: HTMLElement) => new ViewProgress(element);

/** Judith's own line about color, and the proof: the page repaints on request. */
export function Statement() {
  const copy = useSite().content.copy().statement;
  const ref = useRef<HTMLElement>(null);
  const painter = useRef<ThemePainter | null>(null);
  const [theme, setTheme] = useState<ThemeName>("beige");
  useMotion(ref, follow);

  useEffect(() => {
    painter.current = new ThemePainter(document.documentElement);
  }, []);

  return (
    <section ref={ref} aria-labelledby="statement-title" className={styles.section}>
      <h2 id="statement-title" className={styles.title} {...edit("copy.statement.lines")}>
        {copy.lines.map((line, i) => (
          <span key={i} className={styles.line}>{line} </span>
        ))}
      </h2>
      <div className={styles.repaint}>
        <p id="repaint-label" {...edit("copy.statement.repaint")}>{copy.repaint}</p>
        <div role="group" aria-labelledby="repaint-label" className={styles.swatches}>
          {SWATCHES.map((swatch) => (
            <button
              key={swatch.theme}
              type="button"
              aria-pressed={theme === swatch.theme}
              className={styles.swatch}
              style={{ "--swatch": swatch.color } as React.CSSProperties}
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                painter.current?.paint(swatch.theme, box.left + box.width / 2, box.top + box.height / 2);
                setTheme(swatch.theme);
              }}
            >
              <span aria-hidden="true" className={styles.dot} />
              {swatch.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
