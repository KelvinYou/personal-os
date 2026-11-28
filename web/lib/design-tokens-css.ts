import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

/**
 * Standalone pages (the home 3D viewer iframe) cannot load the app stylesheet. This copies the
 * resolved Astryx neutral-theme colours (`light-dark(...)` literals) into `--ds-<name>` custom
 * properties so those pages follow the same theme.
 */
const ALIASES: Record<string, string> = {
  background: "--color-background-body",
  card: "--color-background-card",
  muted: "--color-background-muted",
  foreground: "--color-text-primary",
  "muted-foreground": "--color-text-secondary",
  border: "--color-border",
  ring: "--color-accent",
};
const literal = /^(?:#[0-9a-f]{3,8}|light-dark\(\s*#[0-9a-f]{3,8}\s*,\s*#[0-9a-f]{3,8}\s*\))$/i;

/** Pure: build the `:root` rule from Astryx theme CSS (exported for tests). First literal wins. */
export function tokenRule(themeCss: string): string {
  const found: Record<string, string> = {};
  for (const [, name, value] of themeCss.matchAll(/(--color-[\w-]+):\s*([^;]+);/g)) {
    const v = value.trim();
    if (!(name in found) && literal.test(v)) found[name] = v.replace(/\s+/g, "");
  }
  const decls = Object.entries(ALIASES).flatMap(([alias, token]) => (found[token] ? [`--ds-${alias}:${found[token]}`] : []));
  return decls.length ? `:root{${decls.join(";")}}` : "";
}

export async function designTokenRule(): Promise<string> {
  try {
    const file = createRequire(`${process.cwd()}/package.json`).resolve("@astryxdesign/theme-neutral/theme.css");
    return tokenRule(await readFile(file, "utf8"));
  } catch {
    return "";
  }
}
