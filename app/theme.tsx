"use client";
import { Moon, Sun } from "lucide-react";
export default function Theme() {
  return (
    <button
      type="button"
      className="icon"
      aria-label="Toggle light or dark theme"
      onClick={() => {
        const r = document.documentElement;
        r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark";
      }}
    >
      <Moon className="moon" size={18} />
      <Sun className="sun" size={18} />
    </button>
  );
}
