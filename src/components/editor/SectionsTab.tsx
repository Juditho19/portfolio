import { useMemo, useState } from "react";
import { DesignSheet } from "@/modules/design";
import { move } from "@/modules/editor";
import type { SectionId, SiteContent } from "@/types";
import { Slider, Swatches } from "./controls";
import type { SetField } from "./FieldInput";
import styles from "./editor.module.css";

const NAMES: Record<SectionId, string> = {
  statement: "Color statement", work: "Work", about: "About me", services: "Services", contact: "Contact",
};

/** Order, visibility and look of each section. The hero always stays on top. */
export function SectionsTab({ content, set }: { content: SiteContent; set: SetField }) {
  const { sections, design } = content;
  const sheet = useMemo(() => new DesignSheet(design), [design]);
  const [open, setOpen] = useState<SectionId | null>(null);

  return (
    <ol className={styles.sections}>
      {sections.map(({ id, hidden }, index) => {
        const look = design.sections[id];
        const at = `design.sections.${id}`;
        return (
          <li key={id} className={styles.fold}>
            <button
              type="button" aria-expanded={open === id} className={styles.foldHead}
              onClick={() => {
                setOpen(open === id ? null : id);
                document.getElementById(id === "statement" ? "statement-title" : id)?.scrollIntoView({ block: "start" });
              }}
            >
              <span>{NAMES[id]}</span>
              {hidden ? <small>Hidden</small> : null}
            </button>
            <div className={styles.row}>
              <button type="button" className={styles.plain} disabled={!index} aria-label={`Move ${NAMES[id]} up`} onClick={() => set("sections", move(sections, index, index - 1))}>Up</button>
              <button type="button" className={styles.plain} disabled={index === sections.length - 1} aria-label={`Move ${NAMES[id]} down`} onClick={() => set("sections", move(sections, index, index + 1))}>Down</button>
              <button type="button" className={styles.plain} aria-label={`${hidden ? "Show" : "Hide"} ${NAMES[id]}`} onClick={() => set(`sections.${index}.hidden`, !hidden)}>{hidden ? "Show" : "Hide"}</button>
            </div>
            {open === id ? (
              <div className={styles.fields}>
                <Swatches
                  label="Background" colors={design.colors} names={sheet.groundsFor(id)} value={look.ground} auto
                  onChange={(value) => set(`${at}.ground`, value)}
                />
                <Slider label="Heading size" min={60} max={140} value={look.headingSize} onChange={(value) => set(`${at}.headingSize`, value)} />
                <Slider label="Space" min={50} max={160} value={look.spacing} onChange={(value) => set(`${at}.spacing`, value)} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
