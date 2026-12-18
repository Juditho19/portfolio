import { useRef } from "react";
import { isPictureField, type FieldGroup } from "@/modules/editor";
import type { SiteContent } from "@/types";
import { FieldInput, type SetField } from "./FieldInput";
import styles from "./editor.module.css";
import { useTarget, type Target } from "./useTarget";

interface PicturesTabProps {
  groups: FieldGroup[];
  content: SiteContent;
  target: Target | null;
  set: SetField;
}

/** Every picture on the site in one place, in the order of the page. */
export function PicturesTab({ groups, content, target, set }: PicturesTabProps) {
  const list = useRef<HTMLDivElement>(null);
  useTarget(list, target);

  return (
    <div ref={list}>
      {groups.map((group) => {
        const fields = group.fields.filter(isPictureField);
        if (!fields.length) return null;
        return (
          <section key={group.id} className={`${styles.fields} ${styles.gallery}`}>
            <h3 className={styles.group}>{group.title.replace(/: titles and .*/, "")}</h3>
            {fields.map((field) => (
              <FieldInput key={field.path} field={field} content={content} set={set} />
            ))}
          </section>
        );
      })}
    </div>
  );
}
