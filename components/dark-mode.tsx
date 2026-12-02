"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "dark-mode";

function applyDarkMode(enabled: boolean) {
  document.documentElement.toggleAttribute("dark-mode", enabled);
  localStorage.setItem(STORAGE_KEY, String(enabled));
}

export function DarkMode() {
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    setIsDarkMode(document.documentElement.hasAttribute("dark-mode"));
  }, []);

  function toggle() {
    const next = !document.documentElement.hasAttribute("dark-mode");
    applyDarkMode(next);
    setIsDarkMode(next);
  }

  const label = isDarkMode ? "Switch to light mode" : "Switch to dark mode";

  return (
    <button type="button" onClick={toggle} aria-label={label} title={label}>
      <span className="dark-mode-off">🌙 Dark Mode</span>
      <span className="dark-mode-on">☀️ Light Mode</span>
    </button>
  );
}
