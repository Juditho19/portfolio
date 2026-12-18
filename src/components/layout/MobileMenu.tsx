"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import type { ContactLink } from "@/types";
import styles from "./layout.module.css";
import type { NavItem } from "./nav";

interface MobileMenuProps {
  name: string;
  items: readonly NavItem[];
  contactLinks: ContactLink[];
}

/** Same breakpoint as Tailwind's lg, where the desktop nav takes over. */
const DESKTOP = "(min-width: 64rem)";

/** A native modal dialog: Escape, focus return and the inert page come from the browser. */
export function MobileMenu({ name, items, contactLinks }: MobileMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    const closeOnDesktop = () => {
      if (desktop.matches) dialogRef.current?.close();
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  /** Browsers let Tab leave a modal for their own toolbar; this keeps it cycling inside. */
  const keepFocusInside = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab") return;
    const stops =
      event.currentTarget.querySelectorAll<HTMLElement>("a[href], button");
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={styles.toggle}
      >
        Menu
      </button>
      <dialog
        ref={dialogRef}
        data-menu=""
        aria-label="Menu"
        onKeyDown={keepFocusInside}
        className={styles.menu}
      >
        <div className={styles.sheet}>
          <div className={styles.sheetTop}>
            <p className={styles.brand}>{name.split(" ")[0]}</p>
            <button type="button" onClick={close} className={styles.toggle}>Close</button>
          </div>
          <nav aria-label="Menu" className={styles.sheetNav}>
            <ul>
              {items.map((item) => (
                <li key={item.href}>
                  <a href={item.href} onClick={close}>{item.label}</a>
                </li>
              ))}
            </ul>
          </nav>
          <ul className={styles.sheetLinks}>
            {contactLinks.map((link) => (
              <li key={link.kind}><a href={link.href}>{link.label}</a></li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
