"use client";

import { Ban, Bell, BellOff, CalendarPlus, Flag, MoreHorizontal, Palette, Search, Sparkles, Star, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface HeaderMenuActions {
  onProfile: () => void;
  onReport: () => void;
  onBlock: () => void;
  onSchedule: () => void;
  onReview: () => void;
  onSearch: () => void;
  onSaved: () => void;
  onMute: () => void;
  onWallpaper: () => void;
  onAiSettings: () => void;
}

/** The chat's ⋯ menu. On phones it also holds the buttons that don't fit in the header. */
export function HeaderMenu({ blocked, muted, actions }: { blocked: boolean; muted: boolean; actions: HeaderMenuActions }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  const items = [
    { label: "Schedule a session", icon: CalendarPlus, action: actions.onSchedule, className: "sm:hidden" },
    { label: "Leave a review", icon: Star, action: actions.onReview, className: "sm:hidden" },
    { label: "Search in chat", icon: Search, action: actions.onSearch, className: "sm:hidden" },
    { label: "Pinned and starred", icon: Star, action: actions.onSaved },
    { label: muted ? "Unmute notifications" : "Mute notifications", icon: muted ? Bell : BellOff, action: actions.onMute },
    { label: "Chat wallpaper", icon: Palette, action: actions.onWallpaper },
    { label: "AI answers: who sees them", icon: Sparkles, action: actions.onAiSettings },
    { label: "View profile", icon: UserRound, action: actions.onProfile },
    { label: "Report", icon: Flag, action: actions.onReport, danger: true },
    { label: blocked ? "Unblock" : "Block", icon: Ban, action: actions.onBlock, danger: !blocked },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <Button aria-expanded={open} aria-haspopup="menu" aria-label="More options" onClick={() => setOpen((value) => !value)} size="icon-sm" title="More options" type="button" variant="ghost">
        <MoreHorizontal size={17} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div animate={{ opacity: 1, y: 0 }} className="absolute top-[calc(100%+6px)] right-0 z-30 grid w-52 gap-0.5 rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)" exit={{ opacity: 0, y: -4 }} initial={{ opacity: 0, y: -4 }} role="menu" transition={{ duration: 0.14 }}>
            {items.map(({ label, icon: Icon, action, danger, className }) => (
              <button
                className={cn("flex h-9 items-center gap-2.5 rounded-md px-2.5 text-left text-[13.5px] font-medium transition-colors duration-150", danger ? "text-(--danger) hover:bg-(--danger-soft)" : "hover:bg-(--surface-2)", className)}
                key={label}
                onClick={() => {
                  setOpen(false);
                  action();
                }}
                role="menuitem"
                type="button"
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
