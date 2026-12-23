import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

/** Shared light/dark theme toggle used in public and signed-in navigation. */
export function ThemeToggle({ className = "icon-btn", ...props }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} theme`;
  return (
    <button
      type="button"
      className={className}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      {...props}
    >
      {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}

export default ThemeToggle;
