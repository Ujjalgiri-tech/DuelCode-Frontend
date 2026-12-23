import { createContext, useContext, useEffect, useState, useCallback } from "react";

const ThemeContext = createContext(null);

const THEME_STORAGE_KEY = "duelcode-theme";
const LEGACY_THEME_STORAGE_KEY = "duelcode_theme";

function readSavedTheme() {
  if (typeof localStorage === "undefined") return "dark";
  const saved = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
  return saved === "light" ? "light" : "dark";
}

function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  // Figma uses data-theme; also keep .dark/.light for Tailwind dark: usage
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readSavedTheme);

  useEffect(() => {
    applyTheme(theme);
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
      localStorage.setItem(LEGACY_THEME_STORAGE_KEY, theme);
    }
  }, [theme]);

  // Keep multiple tabs/devices in sync when storage changes.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== THEME_STORAGE_KEY && e.key !== LEGACY_THEME_STORAGE_KEY) return;
      const next = e.newValue === "light" ? "light" : "dark";
      applyTheme(next);
      setThemeState(next);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback(() => setThemeState((t) => (t === "light" ? "dark" : "light")), []);

  const setTheme = useCallback((t) => setThemeState(t === "light" ? "light" : "dark"), []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme: toggle, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
