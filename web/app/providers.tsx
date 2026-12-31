"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

type Mode = "light" | "dark";
const ModeContext = createContext<{ mode: Mode; toggle: () => void }>({ mode: "light", toggle: () => {} });

/** Light/dark preference shared by the nav toggle. The root document supplies the palette. */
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
      // `.dark` keeps Tailwind `dark:` variants in step with the theme.
      document.documentElement.classList.toggle("dark", next === "dark");
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("os-theme", next); } catch {}
      return next;
    });
  }, []);
  return <ModeContext.Provider value={{ mode, toggle }}>{children}</ModeContext.Provider>;
}
