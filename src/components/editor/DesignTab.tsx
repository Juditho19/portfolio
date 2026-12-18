import { contrast } from "@/modules/design";
import type { ColorName, Design } from "@/types";
import { COLOR_LABELS, Slider, Swatches } from "./controls";
import type { SetField } from "./FieldInput";
import styles from "./editor.module.css";

const FONTS: { value: Design["headingFont"]; label: string }[] = [
  { value: "archivo", label: "Archivo, bold and stretchy" },
  { value: "instrument", label: "Instrument Sans, clean" },
  { value: "sora", label: "Sora, round and modern" },
  { value: "playfair", label: "Playfair Display, elegant" },
];
const HERO: { key: keyof Design["hero"]; label: string }[] = [
  { key: "field", label: "Left side" },
  { key: "panel", label: "Right side, and phones" },
  { key: "letters", label: "Giant name" },
];

/** Choices for the whole site. Text colors are worked out from these, so they stay readable. */
export function DesignTab({ design, set }: { design: Design; set: SetField }) {
  const { colors, hero } = design;
  const names = Object.keys(COLOR_LABELS) as ColorName[];
  const faint = contrast(colors[hero.field], colors[hero.letters]) < 3;
  const textFaint = contrast(colors.linen, colors.night) < 7;

  return (
    <div className={styles.fields}>
      <h3 className={styles.group}>Hero colors</h3>
      {HERO.map(({ key, label }) => (
        <Swatches key={key} label={label} colors={colors} names={names} value={hero[key]} onChange={(value) => set(`design.hero.${key}`, value)} />
      ))}
      {faint ? <p role="alert" className={styles.problem}>The giant name is hard to read on this background.</p> : null}

      <h3 className={styles.group}>Your palette</h3>
      <div className={styles.palette}>
        {names.map((name) => (
          <label key={name}>
            <input type="color" value={colors[name]} onChange={(event) => set(`design.colors.${name}`, event.target.value)} />
            {COLOR_LABELS[name]}
          </label>
        ))}
      </div>
      {textFaint ? <p role="alert" className={styles.problem}>Light text and dark text are too close. Some words will be hard to read.</p> : null}

      <h3 className={styles.group}>Text and shape</h3>
      {(["headingFont", "bodyFont"] as const).map((key) => (
        <div key={key} className={styles.field}>
          <label htmlFor={`editor-${key}`}>{key === "headingFont" ? "Heading font" : "Text font"}</label>
          <select id={`editor-${key}`} value={design[key]} onChange={(event) => set(`design.${key}`, event.target.value)}>
            {FONTS.map((font) => <option key={font.value} value={font.value}>{font.label}</option>)}
          </select>
        </div>
      ))}
      <small>The giant name and the word WORK keep their own lettering. Only Archivo can stretch under the pointer.</small>
      <Slider label="Text size" min={85} max={125} value={design.textScale} onChange={(value) => set("design.textScale", value)} />
      <Slider label="Round corners" min={0} max={160} value={design.roundness} onChange={(value) => set("design.roundness", value)} />
    </div>
  );
}
