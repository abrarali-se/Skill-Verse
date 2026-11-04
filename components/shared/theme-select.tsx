"use client";

import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { APP_THEMES } from "@/lib/theme/themes";
import { useAppTheme } from "@/lib/theme/use-app-theme";

function Swatch({ hue }: { hue: number }) {
  return (
    <i
      className="block size-3.5 shrink-0 rounded-full ring-2 ring-(--surface) outline outline-(--line-strong)"
      style={{ background: `oklch(0.58 0.13 ${hue})` }}
    />
  );
}

/** Dropdown that saves the colour theme to the signed-in user's account. */
export function ThemeSelect({ className, labelClassName }: { className?: string; labelClassName?: string }) {
  const { themeId, selectTheme } = useAppTheme();
  const [open, setOpen] = useState(false);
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
    <div className={cn("relative", className)} ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Colour theme: ${active.name}`}
        className="flex h-9 items-center gap-2 rounded-lg border border-(--line) bg-(--surface) px-2.5 text-[13px] font-semibold whitespace-nowrap text-(--text) transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--primary-solid)"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <Swatch hue={active.hue} />
        <span className={labelClassName}>{active.name}</span>
        <ChevronDown className={cn("text-(--text-subtle) transition-transform duration-200", open && "rotate-180")} size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            aria-label="Colour theme"
            className="absolute top-[calc(100%+6px)] right-0 z-40 grid min-w-38 gap-0.5 rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="listbox"
            transition={{ duration: 0.16 }}
          >
            {APP_THEMES.map((theme) => (
              <button
                aria-selected={theme.id === themeId}
                className="flex h-9 items-center gap-2.5 rounded-md px-2.5 text-left text-[13.5px] font-semibold text-(--text) transition-colors duration-150 hover:bg-(--surface-2)"
                key={theme.id}
                onClick={() => void choose(theme.id)}
                role="option"
                type="button"
              >
                <Swatch hue={theme.hue} />
                {theme.name}
                {theme.id === themeId && <Check className="ml-auto text-(--primary-text)" size={14} strokeWidth={3} />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
