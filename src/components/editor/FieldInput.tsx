import { useId, useState } from "react";
import { PictureShrinker, read, type Field } from "@/modules/editor";
import type { Picture, SiteContent } from "@/types";
import { Slider } from "./controls";
import { HeroField } from "./HeroField";
import styles from "./editor.module.css";

export type SetField = (path: string, value: unknown) => void;

interface FieldInputProps {
  field: Field;
  content: SiteContent;
  set: SetField;
}

/** The right control for a field. Pictures are shrunk here, before they join the draft. */
export function FieldInput({ field, content, set }: FieldInputProps) {
  const id = useId();
  const value = read(content, field.path);
  const help = field.help ? <small id={`${id}-help`}>{field.help}</small> : null;
  const common = { id, "aria-describedby": field.help ? `${id}-help` : undefined };

  if (field.kind === "shown") {
    return (
      <label data-field={field.path} className={styles.check}>
        <input
          type="checkbox"
          checked={value === "approved"}
          onChange={(event) => set(field.path, event.target.checked ? "approved" : "draft")}
        />
        {field.label}
      </label>
    );
  }
  if (field.kind === "picture" || field.kind === "pictures") {
    return <PictureField field={field} value={value as Picture | Picture[] | null} set={set} />;
  }
  if (field.kind === "hero") return <HeroField field={field} portraits={content.portraits} set={set} />;
  if (field.kind === "slider") {
    return (
      <div data-field={field.path}>
        <Slider label={field.label} min={field.min} max={field.max} value={value as number} onChange={(next) => set(field.path, next)} />
      </div>
    );
  }
  if (field.kind === "rows") {
    return <RowsField field={field} value={value as Record<string, string>[]} set={set} />;
  }

  return (
    <div data-field={field.path} className={styles.field}>
      <label htmlFor={id}>{field.label}</label>
      {field.kind === "choice" ? (
        <select {...common} value={value as string} onChange={(event) => set(field.path, event.target.value)}>
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : field.kind === "long" ? (
        <textarea {...common} rows={4} value={value as string} onChange={(event) => set(field.path, event.target.value)} />
      ) : field.kind === "lines" ? (
        <LinesInput {...common} value={value as string[]} onChange={(lines) => set(field.path, lines)} />
      ) : (
        <input
          {...common}
          type={field.kind === "link" ? "url" : "text"}
          inputMode={field.kind === "link" ? "url" : undefined}
          value={value as string}
          onChange={(event) => {
            const text = event.target.value;
            // The giant letters are drawn, so only letters that have a drawing are let in.
            set(field.path, field.kind === "caps" ? text.toUpperCase().replace(/[^A-Z0-9 '&.-]/g, "") : text);
          }}
        />
      )}
      {help}
    </div>
  );
}

interface LinesInputProps {
  id: string;
  "aria-describedby"?: string;
  value: string[];
  onChange: (lines: string[]) => void;
}

/** Keeps the empty line being typed, while the draft only gets the full ones. */
function LinesInput({ value, onChange, ...rest }: LinesInputProps) {
  const [text, setText] = useState(value.join("\n"));
  const clean = (raw: string) => raw.split("\n").map((line) => line.trim()).filter(Boolean);
  // An undo changes the draft from outside: show that instead of the old typing.
  const shown = clean(text).join("\n") === value.join("\n") ? text : value.join("\n");
  return (
    <textarea
      {...rest}
      rows={Math.min(12, Math.max(4, shown.split("\n").length + 1))}
      value={shown}
      onChange={(event) => {
        setText(event.target.value);
        onChange(clean(event.target.value));
      }}
    />
  );
}

interface PictureFieldProps {
  field: Extract<Field, { kind: "picture" | "pictures" }>;
  value: Picture | Picture[] | null;
  set: SetField;
}

function PictureField({ field, value, set }: PictureFieldProps) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const single = field.kind === "picture" ? field : null;
  const pictures = Array.isArray(value) ? value : value ? [value] : [];
  const many = field.kind === "pictures";
  const save = (next: Picture[]) => set(field.path, many ? next : (next[0] ?? null));

  const load = async (file: File | undefined, at: number) => {
    if (!file) return;
    setBusy(true);
    try {
      const picture = await new PictureShrinker().shrink(file, pictures[at]?.alt ?? "", single?.portrait);
      setProblem(null);
      save(at < pictures.length ? pictures.map((old, i) => (i === at ? picture : old)) : [...pictures, picture]);
    } catch (error) {
      setProblem((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const chooser = (label: string, at: number) => (
    <label className={styles.upload}>
      {label}
      <input
        type="file"
        accept="image/*,.heic,.heif,.zip"
        onChange={(event) => {
          void load(event.target.files?.[0], at);
          event.target.value = "";
        }}
      />
    </label>
  );
  const room = many ? pictures.length < field.most : !pictures.length;

  return (
    <div data-field={field.path} role="group" aria-label={field.label} className={styles.field}>
      <p className={styles.label}>{field.label}</p>
      {pictures.map((picture, i) => (
        <div key={i} className={styles.picture}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture.src} alt="" />
          {single?.decorative ? null : (
            <label>
              Describe it for people who can&apos;t see it
              <input
                type="text"
                value={picture.alt}
                onChange={(event) =>
                  save(pictures.map((old, at) => (at === i ? { ...old, alt: event.target.value } : old)))
                }
              />
            </label>
          )}
          <div className={styles.row}>
            {chooser("Replace", i)}
            {many || field.optional ? (
              <button type="button" className={styles.remove} onClick={() => save(pictures.filter((_, at) => at !== i))}>
                {single?.original ? "Bring back the original" : "Remove"}
              </button>
            ) : null}
          </div>
        </div>
      ))}
      {single?.original && !pictures.length ? (
        <div className={styles.picture}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={single.original} alt="" />
          <div className={styles.row}>{chooser("Replace", 0)}</div>
        </div>
      ) : room ? (
        chooser(many ? "Add a picture" : "Upload a picture", pictures.length)
      ) : null}
      {busy ? <p role="status" className={styles.working}>Getting your picture ready…</p> : null}
      {problem ? <p role="alert" className={styles.problem}>{problem}</p> : null}
      {field.help ? <small>{field.help}</small> : null}
    </div>
  );
}

interface RowsFieldProps {
  field: Extract<Field, { kind: "rows" }>;
  value: Record<string, string>[];
  set: SetField;
}

function RowsField({ field, value, set }: RowsFieldProps) {
  return (
    <div data-field={field.path} role="group" aria-label={field.label} className={styles.field}>
      <p className={styles.label}>{field.label}</p>
      {value.map((row, i) => (
        <div key={i} className={styles.card}>
          {field.columns.map((column) => (
            <label key={column.key}>
              {column.label}
              <input
                type={column.link ? "url" : "text"}
                value={row[column.key]}
                onChange={(event) =>
                  set(field.path, value.map((old, at) => (at === i ? { ...old, [column.key]: event.target.value } : old)))
                }
              />
            </label>
          ))}
          {value.length > 1 ? (
            <button type="button" className={styles.remove} onClick={() => set(field.path, value.filter((_, at) => at !== i))}>
              Remove
            </button>
          ) : null}
        </div>
      ))}
      <button type="button" className={styles.plain} onClick={() => set(field.path, [...value, field.blank])}>{field.add}</button>
      {field.help ? <small>{field.help}</small> : null}
    </div>
  );
}
