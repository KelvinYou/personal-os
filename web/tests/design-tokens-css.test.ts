import assert from "node:assert/strict";
import { test } from "vitest";
import { designTokenRule, tokenRule } from "@/lib/design-tokens-css";

const theme = `@scope ([data-astryx-theme="neutral"]) {
  :scope { --color-background-body: light-dark(#f1f1f1, #1b1b1b); --color-border: #00000014;
    --color-text-primary: var(--color-on-dark); --color-text-primary: light-dark(#000000, #ffffff); }
  .x { --color-border: #ff0000; }
}`;

test("Astryx colours become --ds-* aliases", () => {
  const rule = tokenRule(theme);
  assert.match(rule, /--ds-background:light-dark\(#f1f1f1,#1b1b1b\)/);
  assert.match(rule, /--ds-border:#00000014/); // first literal wins over later overrides
  assert.match(rule, /--ds-foreground:light-dark\(#000000,#ffffff\)/); // var() references are skipped
});

test("unreadable or empty theme yields no rule", () => {
  assert.equal(tokenRule("export { Color } from 'three';"), "");
});

test("the installed Astryx neutral theme resolves every alias", async () => {
  const rule = await designTokenRule();
  for (const alias of ["background", "card", "muted", "foreground", "muted-foreground", "border", "ring"]) assert.match(rule, new RegExp(`--ds-${alias}:`));
});
