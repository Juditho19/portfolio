import type { ButtonLinkProps } from "@/types";
import styles from "./button.module.css";

export function ButtonLink({ href, children, variant = "solid", external, arrow, "data-edit": place }: ButtonLinkProps) {
  return (
    <a
      href={href}
      data-edit={place}
      className={`${styles.button} ${styles[variant]} ${arrow ? styles.withArrow : ""}`}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      <span className={styles.label}>{children}</span>
      {arrow ? (
        <span aria-hidden="true" className={styles.arrow}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d="m4 5 5 5-5 5M10.5 5l5 5-5 5" />
          </svg>
        </span>
      ) : null}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  );
}
