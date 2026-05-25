"use client";

import { useMemo } from "react";
import { useTheme } from "next-themes";
import type { ThemeProviderProps } from "next-themes";

/**
 * Forbidden Forest Theme — Dark mode variant.
 *
 * Deep forest-green + muted earth tones.
 * Toggle in Settings → Appearance → "Forbidden Forest".
 */

export const forbiddenForestTheme = {
  name: "forbidden-forest",
  type: "dark" as const,
  colors: {
    // ── Core ──────────────────────────────────────
    background: "#0a0f0d", // deep forest green-black
    foreground: "#c8e6c9", // soft green-grey text
    card: "#111c14", // slightly lighter dark green
    cardForeground: "#dff0e0",
    popover: "#0f1a11",
    popoverForeground: "#c8e6c9",

    // ── Interactive ────────────────────────────────
    primary: "#1b5e20", // forest green (MUI green 900)
    primaryForeground: "#ffffff",
    secondary: "#1a2e1a",
    secondaryForeground: "#a5d6a7",
    accent: "#2e4a30",
    accentForeground: "#c8e6c9",

    // ── Muted / destructive ──────────────────────
    muted: "#1e2e1a",
    mutedForeground: "#6b8a6e",
    destructive: "#c62828", // deep red (warning in forest)
    destructiveForeground: "#ffffff",

    // ── Borders, inputs, rings ─────────────────
    border: "#1f2e1a",
    input: "#1a2e1a",
    ring: "#2e7d32",

    // ── Chart (Recharts / Mermaid) ────────────
    chart1: "#2e7d32", // green
    chart2: "#558b2f", // lime-green
    chart3: "#aed581", // light green
    chart4: "#f9a825", // amber (Snitch!)
    chart5: "#8d6e63", // brown

    // ── Sidebar ──────────────────────────────────
    sidebar: "#080c0a",
    sidebarForeground: "#c8e6c9",
    sidebarPrimary: "#2e7d32",
    sidebarPrimaryForeground: "#ffffff",
    sidebarAccent: "#1b5e20",
    sidebarAccentForeground: "#c8e6c9",
    sidebarBorder: "#1a2e1a",
  },
};

/**
 * Inject Forbidden Forest CSS variables into `<head>`.
 *
 * Call this once in the app layout or Settings page.
 */
export function injectForbiddenForestCSS(): () => void {
  const id = "forbidden-forest-theme";
  const existing = document.getElementById(id);
  if (existing) return () => {}; // already injected

  const style = document.createElement("style");
  style.id = id;
  style.textContent = `
    [data-theme="forbidden-forest"], .theme-forbidden-forest {
      --background: 10 15 13;
      --foreground: 200 230 201;
      --card: 17 28 20;
      --card-foreground: 223 240 224;
      --popover: 15 26 17;
      --popover-foreground: 200 230 201;
      --primary: 27 94 32;
      --primary-foreground: 255 255 255;
      --secondary: 26 46 26;
      --secondary-foreground: 165 214 167;
      --accent: 46 74 48;
      --accent-foreground: 200 230 201;
      --muted: 30 46 26;
      --muted-foreground: 107 138 110;
      --destructive: 198 40 40;
      --destructive-foreground: 255 255 255;
      --border: 31 46 26;
      --input: 26 46 26;
      --ring: 46 125 50;
      --chart-1: 46 125 50;
      --chart-2: 85 139 47;
      --chart-3: 174 213 129;
      --chart-4: 249 168 37;
      --chart-5: 141 110 99;
      --sidebar: 8 12 10;
      --sidebar-foreground: 200 230 201;
      --sidebar-primary: 46 125 50;
      --sidebar-primary-foreground: 255 255 255;
      --sidebar-accent: 27 94 32;
      --sidebar-accent-foreground: 200 230 201;
      --sidebar-border: 26 46 26;
    }
  `;
  document.head.appendChild(style);

  return () => {
    style.remove();
  };
}

/**
 * Theme switcher hook — adds "forbidden-forest" as an option.
 *
 * Usage:
 * ```tsx
 * const { setTheme } = useForbiddenForestTheme();
 * setTheme("forbidden-forest");
 * ```
 */
export function useForbiddenForestTheme() {
  const { setTheme, theme, themes } = useTheme();

  const setForbiddenForest = () => {
    injectForbiddenForestCSS();
    setTheme("forbidden-forest");
  };

  const availableThemes = useMemo(
    () => [...themes, "forbidden-forest"],
    [themes],
  );

  return {
    setTheme,
    setForbiddenForest,
    currentTheme: theme,
    availableThemes,
    isForbiddenForest: theme === "forbidden-forest",
  };
}
