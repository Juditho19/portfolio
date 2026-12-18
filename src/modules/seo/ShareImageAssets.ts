import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Loads what the share image needs from disk: the image renderer cannot read
 * CSS variables or .woff2 fonts. Owner: seo-agent (QL-2).
 */
export class ShareImageAssets {
  constructor(private readonly projectRoot: string) {}

  /** League Gothic, converted from the installed package's .woff2 file. */
  font(): Promise<Buffer> {
    return readFile(
      join(this.projectRoot, "src/modules/seo/fonts/league-gothic-latin.ttf"),
    );
  }

  /** Reads --color-<name> values, so tokens.css stays the only source. */
  async colors<Name extends string>(
    ...names: Name[]
  ): Promise<Record<Name, string>> {
    const css = await readFile(
      join(this.projectRoot, "src/styles/tokens.css"),
      "utf8",
    );
    const entries = names.map((name) => [name, this.color(css, name)]);
    return Object.fromEntries(entries) as Record<Name, string>;
  }

  private color(css: string, name: string): string {
    const value = css.match(
      new RegExp(`--color-${name}:\\s*(#[0-9a-f]{3,8})\\s*;`, "i"),
    )?.[1];
    if (!value) {
      throw new Error(`Share image: no hex --color-${name} in tokens.css`);
    }
    return value;
  }
}
