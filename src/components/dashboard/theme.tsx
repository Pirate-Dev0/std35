"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

/** Thème clair / sombre de l'espace client (réglé dans Paramètres, gardé dans ce navigateur). */
type DashTheme = "light" | "dark";

const STORAGE_KEY = "std35_dash_theme";

const DashThemeContext = createContext<{
  theme: DashTheme;
  toggleTheme: () => void;
  setTheme: (theme: DashTheme) => void;
} | null>(null);

export function DashThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<DashTheme>("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique du choix enregistré
      if (saved === "dark" || saved === "light") setThemeState(saved);
    } catch {
      // localStorage indisponible : on reste en clair
    }
  }, []);

  const setTheme = useCallback((next: DashTheme) => {
    setThemeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [setTheme, theme]);

  return (
    <DashThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </DashThemeContext.Provider>
  );
}

export function useDashTheme() {
  const ctx = useContext(DashThemeContext);
  if (!ctx) throw new Error("useDashTheme doit être utilisé dans un DashThemeProvider.");
  return ctx;
}
