"use client";

import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { LinkProvider } from "@astryxdesign/core/Link";
import { neutralTheme } from "@astryxdesign/theme-neutral/built";

type Mode = "light" | "dark";
const ModeContext = createContext<{ mode: Mode; toggle: () => void }>({ mode: "light", toggle: () => {} });

/** Light/dark preference shared by the nav toggle; Astryx owns every colour. */
export function useColorMode() {
  return useContext(ModeContext);
}

export function Providers({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("light");
  useEffect(() => {
    setMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);
  const toggle = useCallback(() => {
    setMode(current => {
      const next: Mode = current === "dark" ? "light" : "dark";
      // `.dark` keeps Tailwind `dark:` variants in step with the Astryx scheme.
      document.documentElement.classList.toggle("dark", next === "dark");
      try { localStorage.setItem("os-theme", next); } catch {}
      return next;
    });
  }, []);
  return (
    <ModeContext.Provider value={{ mode, toggle }}>
      <Theme theme={neutralTheme} mode={mode}>
        <LinkProvider component={Link}>{children}</LinkProvider>
      </Theme>
    </ModeContext.Provider>
  );
}
