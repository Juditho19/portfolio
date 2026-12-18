import type { ColorName, Design, SectionId, Swatch } from "@/types";
import { contrast, firstReadable, mix, mostReadable } from "./color";

export type CssVariables = Record<`--${string}`, string>;

const FONTS: Record<Design["headingFont"], string> = {
  archivo: '"Archivo Variable"',
  instrument: '"Instrument Sans Variable"',
  sora: '"Sora Variable"',
  playfair: '"Playfair Display Variable"',
};

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/**
 * Turns Judith's design choices into CSS variables. Where she picks a ground,
 * the colors of the text on it are worked out here, so it always stays readable.
 */
export class DesignSheet {
  constructor(private readonly design: Design) {}

  /** For the whole page. */
  page(): CssVariables {
    const { colors, headingFont, bodyFont, textScale, roundness } = this.design;
    const variables: CssVariables = {
      "--font-sans": `${FONTS[bodyFont]}, system-ui, sans-serif`,
      "--font-heading": `${FONTS[headingFont]}, system-ui, sans-serif`,
      "--text-scale": String(textScale / 100),
      "--round": String(roundness / 100),
    };
    for (const [name, value] of Object.entries(colors)) {
      variables[`--color-${kebab(name)}`] = value;
    }
    return variables;
  }

  /** For one section: its sizes always, its colors only where she chose a ground. */
  section(id: SectionId): CssVariables {
    const { ground, headingSize, spacing } = this.design.sections[id];
    const sizes: CssVariables = {
      "--heading-scale": String(headingSize / 100),
      "--space-scale": String(spacing / 100),
    };
    return ground === "auto" ? sizes : { ...sizes, ...this.grounds(id, this.color(ground)) };
  }

  /** The hero is drawn on a canvas, which cannot read CSS variables. */
  hero(): { field: Swatch; panel: Swatch } {
    const { field, panel, letters } = this.design.hero;
    return {
      field: { ground: this.color(field), ink: this.color(letters) },
      panel: { ground: this.color(panel), ink: this.textOn(this.color(panel)) },
    };
  }

  heroText(): CssVariables {
    const { field, panel } = this.hero();
    const onField = this.textOn(field.ground);
    const onPanel = this.textOn(panel.ground);
    return {
      "--hero-field": field.ground,
      "--hero-panel": panel.ground,
      "--hero-letters": field.ink,
      "--on-hero-field": onField,
      "--on-hero-panel": onPanel,
      "--button-on-field": this.textOn(onField),
      "--button-on-panel": this.textOn(onPanel),
    };
  }

  /** Grounds that suit a section. Contact keeps light text, so it needs a dark one. */
  groundsFor(id: SectionId): ColorName[] {
    const names = Object.keys(this.design.colors) as ColorName[];
    return id === "contact"
      ? names.filter((name) => contrast(this.color(name), this.design.colors.linen) >= 4.5)
      : names;
  }

  private color(name: ColorName): string {
    return this.design.colors[name];
  }

  private textOn(ground: string): string {
    const { linen, night } = this.design.colors;
    return mostReadable(ground, [linen, night]);
  }

  private grounds(id: SectionId, ground: string): CssVariables {
    const { terracotta, beige, linen, night, sand, olive } = this.design.colors;
    const text = this.textOn(ground);
    if (id === "work") {
      return {
        "--dusk": ground,
        "--on-dusk": text,
        "--glow": firstReadable(ground, [terracotta, sand, beige, olive, text], 3),
      };
    }
    if (id === "about") return { "--field": ground, "--on-field": text };
    if (id === "contact") return { "--contact-ground": ground };
    const pop = firstReadable(ground, [terracotta, beige, linen, night], 4.5);
    return {
      "--ground": ground,
      "--text": text,
      "--quiet": mix(text, ground, 0.18),
      "--pop": pop,
      "--on-pop": this.textOn(pop),
    };
  }
}
