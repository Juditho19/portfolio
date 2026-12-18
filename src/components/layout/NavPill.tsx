"use client";

import { useEffect, useState } from "react";
import { edit } from "@/components/site/SiteContext";
import type { NavItem } from "./nav";
import styles from "./layout.module.css";

/** The section crossing the middle of the screen is marked in the pill. */
export function NavPill({ name, items }: { name: string; items: readonly NavItem[] }) {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const href = `#${entry.target.id}`;
          if (entry.isIntersecting) setCurrent(href);
          else setCurrent((now) => (now === href ? null : now));
        }
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const item of items) {
      const section = document.querySelector(item.href);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <div className={styles.pill}>
      <a href="#top" aria-label={`${name}, back to top`} className={styles.brand} data-brand="">
        {name.split(" ")[0]}
      </a>
      <nav aria-label="Main" className={styles.nav}>
        <ul>
          {items.map((item) => (
            <li key={item.href}>
              <a href={item.href} {...edit(`copy.nav.${item.href.slice(1)}`)} aria-current={current === item.href ? "true" : undefined}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
