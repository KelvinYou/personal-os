import type { Config } from "tailwindcss";

/** Tailwind is layout glue only; every colour and radius resolves to an Astryx token. */
const token = (name: string) => `color-mix(in srgb, var(${name}) calc(<alpha-value> * 100%), transparent)`;

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  // Astryx ships its own reset (@astryxdesign/core/reset.css); Tailwind's would override it unlayered.
  corePlugins: { preflight: false },
  theme: {
    container: { center: true, padding: "1.5rem", screens: { "2xl": "1400px" } },
    extend: {
      fontFamily: {
        sans: ["var(--font-family-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-family-code)", "ui-monospace", "monospace"],
      },
      colors: {
        border: token("--color-border"),
        background: token("--color-background-body"),
        foreground: token("--color-text-primary"),
        muted: { DEFAULT: token("--color-background-muted"), foreground: token("--color-text-secondary") },
        card: { DEFAULT: token("--color-background-card"), foreground: token("--color-text-primary") },
        action: { DEFAULT: token("--color-accent"), foreground: token("--color-on-accent") },
        ring: token("--color-accent"),
        ok: token("--color-text-success"),
        warning: token("--color-text-warning"),
        critical: token("--color-text-error"),
      },
      borderRadius: {
        lg: "var(--radius-container)",
        md: "var(--radius-element)",
        sm: "var(--radius-inner)",
      },
    },
  },
  plugins: [],
};

export default config;
