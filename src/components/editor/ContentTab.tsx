import { useEffect, useRef, useState } from "react";
import { blankItem, move, type FieldGroup } from "@/modules/editor";
import type { SiteContent } from "@/types";
import { FieldInput, type SetField } from "./FieldInput";
import styles from "./editor.module.css";

interface ContentTabProps {
  groups: FieldGroup[];
  content: SiteContent;
  target: { group: string; field: string; turn: number } | null;
  set: SetField;
}

/** Every text, link and picture, one fold for each part of the page. */
export function ContentTab({ groups, content, target, set }: ContentTabProps) {
  const [openGroup, setOpenGroup] = useState<string | null>(target?.group ?? null);
  const [seen, setSeen] = useState(target?.turn ?? 0);
  const list = useRef<HTMLDivElement>(null);

  // A click on the page opens its fold, even if another one was open.
  if (target && target.turn !== seen) {
    setSeen(target.turn);
    setOpenGroup(target.group);
  }

  useEffect(() => {
    if (!target) return;
    const place = list.current?.querySelector<HTMLElement>(`[data-field="${target.field}"]`);
    place?.scrollIntoView({ block: "center" });
    place?.querySelector<HTMLElement>("input, textarea, button, select")?.focus({ preventScroll: true });
  }, [target]);

  const add = (name: "projects" | "services" | "testimonials") => {
    const item = name === "projects"
      ? blankItem.projects(content.projects.map((project) => project.slug))
      : blankItem[name]();
    set(name, [...content[name], item]);
    setOpenGroup(`${name}.${content[name].length}`);
  };

  return (
    <div ref={list}>
      {groups.map((group) => {
        const shown = openGroup === group.id;
        return (
          <section key={group.id} className={styles.fold}>
            <button
              type="button"
              aria-expanded={shown}
              className={styles.foldHead}
              onClick={() => setOpenGroup(shown ? null : group.id)}
            >
              <span>{group.title}</span>
              {group.hidden ? <small>Hidden</small> : null}
            </button>
            {shown ? (
              <div className={styles.fields}>
                {group.item ? <ItemTools item={group.item} content={content} set={set} onMoved={setOpenGroup} /> : null}
                {group.fields.map((field) => (
                  <FieldInput key={field.path} field={field} content={content} set={set} />
                ))}
              </div>
            ) : null}
          </section>
        );
      })}
      <div className={styles.adders}>
        <button type="button" className={styles.plain} onClick={() => add("projects")}>Add a project</button>
        <button type="button" className={styles.plain} disabled={content.services.length >= 6} onClick={() => add("services")}>Add a service</button>
        <button type="button" className={styles.plain} onClick={() => add("testimonials")}>Add a testimonial</button>
      </div>
    </div>
  );
}

interface ItemToolsProps {
  item: NonNullable<FieldGroup["item"]>;
  content: SiteContent;
  set: SetField;
  onMoved: (group: string | null) => void;
}

function ItemTools({ item: { list, index }, content, set, onMoved }: ItemToolsProps) {
  const items: unknown[] = content[list];
  const shift = (to: number) => {
    set(list, move(items, index, to));
    onMoved(`${list}.${to}`);
  };
  return (
    <div className={styles.row}>
      <button type="button" className={styles.plain} disabled={index === 0} onClick={() => shift(index - 1)}>Move up</button>
      <button type="button" className={styles.plain} disabled={index === items.length - 1} onClick={() => shift(index + 1)}>Move down</button>
      <button
        type="button"
        className={styles.remove}
        onClick={() => {
          set(list, items.filter((_, i) => i !== index));
          onMoved(null);
        }}
      >
        Remove
      </button>
    </div>
  );
}
