import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider, useTheme, THEME_STORAGE_KEY } from "../context/ThemeContext";
import { ThemeToggle } from "../components/common/ThemeToggle";

function Probe() {
  const { theme } = useTheme();
  return <span data-testid="theme">{theme}</span>;
}

function setupMatchMedia(prefersLight) {
  const listeners = [];
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: query.includes("prefers-color-scheme: light") ? prefersLight : false,
    media: query,
    addEventListener: (_e, cb) => listeners.push(cb),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
  return listeners;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.className = "";
});

afterEach(() => vi.restoreAllMocks());

describe("global theme system", () => {
  it("uses the system preference when no theme has been chosen", () => {
    setupMatchMedia(true);
    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(document.documentElement.classList.contains("light")).toBe(true);
    // Respecting system preference must not write a forced choice.
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("restores the saved theme after refresh", () => {
    setupMatchMedia(false);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
  });

  it("toggles immediately and persists the selection", async () => {
    setupMatchMedia(false);
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
        <ThemeToggle />
      </ThemeProvider>
    );
    expect(screen.getByTestId("theme").textContent).toBe("dark");
    await user.click(screen.getByRole("button", { name: /Switch to light theme/i }));
    expect(screen.getByTestId("theme").textContent).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });
});
