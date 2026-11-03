"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { usePresence } from "@/components/shared/motion";
import { APP_THEMES } from "@/lib/theme/themes";
import { useAppTheme } from "@/lib/theme/use-app-theme";

function swatchColour(hue: number) {
  return `oklch(0.58 0.13 ${hue})`;
}

/** Dropdown that saves the colour theme to the signed-in user's account. */
export function ThemeSelect({ className = "" }: { className?: string }) {
  const { themeId, selectTheme } = useAppTheme();
  const [open, setOpen] = useState(false);
  const menu = usePresence(open, 140);
  const rootRef = useRef<HTMLDivElement>(null);
  const active = APP_THEMES.find((theme) => theme.id === themeId) ?? APP_THEMES[0];

  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  async function choose(id: string) {
    setOpen(false);
    if (id === themeId) return;

    const saved = await selectTheme(id);
    if (!saved) toast.error("Your theme couldn't be saved. Please try again.");
  }

  return (
    <div className={`theme-select ${className}`} ref={rootRef}>
      <button
        type="button"
        className="theme-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Colour theme: ${active.name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <i style={{ background: swatchColour(active.hue) }} />
        <span>{active.name}</span>
        <ChevronDown size={14} data-open={open} />
      </button>

      {menu.mounted && (
        <div className="theme-select-menu sv-pop" data-state={menu.status} role="listbox" aria-label="Colour theme">
          {APP_THEMES.map((theme) => (
            <button
              key={theme.id}
              type="button"
              role="option"
              aria-selected={theme.id === themeId}
              onClick={() => void choose(theme.id)}
            >
              <i style={{ background: swatchColour(theme.hue) }} />
              {theme.name}
              {theme.id === themeId && <Check size={14} strokeWidth={3} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
