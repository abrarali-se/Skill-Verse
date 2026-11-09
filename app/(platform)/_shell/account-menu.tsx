"use client";

import { ChevronDown, LayoutDashboard, LogOut, ShieldCheck, SlidersHorizontal, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/app-ui/primitives";
import { ThemeSelect } from "@/components/shared/theme-select";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { createClient } from "@/lib/supabase/client";
import { hardNavigate } from "@/lib/hard-navigate";
import { cn } from "@/lib/utils";
import { useAppUser } from "@/shared/auth/app-user-context";

const LINKS = [
  { href: "/account/profile", label: "Profile", icon: UserRound },
  { href: "/account/security", label: "Sign-in and security", icon: ShieldCheck },
  { href: "/account/preferences", label: "Preferences", icon: SlidersHorizontal },
];

/** The menu behind the avatar: account pages, appearance and signing out. */
export function AccountMenu() {
  const user = useAppUser();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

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

  async function signOut() {
    await createClient().auth.signOut();
    hardNavigate("/login");
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className={cn(
          "flex h-10 items-center gap-1.5 rounded-lg p-1 pr-1.5 transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
          open && "bg-(--surface-2)",
        )}
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <Avatar initials={user.initials} size="sm" url={user.avatarUrl} />
        <ChevronDown className={cn("text-(--text-subtle) transition-transform duration-200", open && "rotate-180")} size={14} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-[calc(100%+6px)] right-0 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-lg)"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="menu"
            transition={{ duration: 0.16 }}
          >
            <div className="flex items-center gap-3 border-b border-(--line) p-4">
              <Avatar initials={user.initials} url={user.avatarUrl} />
              <span className="grid min-w-0">
                <strong className="truncate text-sm font-bold">{user.name}</strong>
                <small className="truncate text-[12.5px] text-(--text-muted)">{user.email}</small>
              </span>
            </div>

            <div className="grid gap-0.5 p-1.5">
              <Link className="flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 hover:bg-(--surface-2)" href="/dashboard" onClick={() => setOpen(false)} role="menuitem">
                <LayoutDashboard className="text-(--text-muted)" size={16} /> Dashboard
              </Link>
              {LINKS.map(({ href, label, icon: Icon }) => (
                <Link className="flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium transition-colors duration-150 hover:bg-(--surface-2)" href={href} key={href} onClick={() => setOpen(false)} role="menuitem">
                  <Icon className="text-(--text-muted)" size={16} /> {label}
                </Link>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-(--line) p-3">
              <ThemeSelect />
              <ThemeToggle />
            </div>

            <div className="border-t border-(--line) p-1.5">
              <button
                className="flex h-9.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-(--danger) transition-colors duration-150 hover:bg-(--danger-soft)"
                onClick={() => void signOut()}
                role="menuitem"
                type="button"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
