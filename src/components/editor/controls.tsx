import { useId } from "react";
import type { ColorName, Design } from "@/types";
import styles from "./editor.module.css";

export const COLOR_LABELS: Record<ColorName, string> = {
  navy: "Navy", olive: "Olive", beige: "Beige", terracotta: "Terracotta", charcoal: "Charcoal",
  linen: "Light text", night: "Dark text", cloth: "Page ground",
  sand: "Deep beige", oliveDeep: "Deep olive", terracottaDeep: "Deep terracotta",
};

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label} <output htmlFor={id}>{value}%</output></label>
      <input
        id={id} type="range" min={min} max={max} step={5} value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

interface SwatchesProps {
  label: string;
  colors: Design["colors"];
  names: ColorName[];
  value: ColorName | "auto";
  auto?: boolean;
  onChange: (value: ColorName | "auto") => void;
}

export function Swatches({ label, colors, names, value, auto, onChange }: SwatchesProps) {
  return (
    <div role="group" aria-label={label} className={styles.field}>
      <p className={styles.label}>{label}</p>
      <div className={styles.swatches}>
        {auto ? (
          <button type="button" aria-pressed={value === "auto"} className={styles.auto} onClick={() => onChange("auto")}>
            Automatic
          </button>
        ) : null}
        {names.map((name) => (
          <button
            key={name} type="button" aria-label={COLOR_LABELS[name]} title={COLOR_LABELS[name]}
            aria-pressed={value === name} className={styles.swatch} style={{ background: colors[name] }}
            onClick={() => onChange(name)}
          />
        ))}
      </div>
    </div>
  );
}
