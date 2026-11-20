"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { BottomNav } from "./bottom-nav";
import { ChatInboxProvider, useChatInbox } from "@/shared/chat/chat-inbox";
import { ShellChromeContext } from "@/shared/platform/shell-chrome";
import { GlobalSearch } from "./global-search";
import { LiveUpdates } from "./live-updates";
import { ReturnToCall } from "./return-to-call";
import { activeNavItem, NAV_SECTIONS } from "./nav-config";
import { NotificationBell } from "./notification-bell";
import { prefetchProps, warmUpPages } from "./page-data";

function SidebarContent({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  const active = activeNavItem(pathname);
  const { unreadTotal } = useChatInbox();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center border-b border-(--line) px-5">
        <Link aria-label="Dashboard" className="rounded-lg" href="/dashboard" onClick={onNavigate}>
          <Brand tile />
        </Link>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto p-3">
        {NAV_SECTIONS.map((section, index) => (
          <div className={cn(index > 0 && "mt-5")} key={section.title ?? "main"}>
            {section.title && <p className="mb-1.5 px-2.5 text-xs font-semibold text-(--text-subtle)">{section.title}</p>}
            <ul className="grid gap-0.5">
              {section.items.map(({ href, label, icon: Icon, soon }) => {
                if (soon) {
                  return (
                    <li className="flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-semibold text-(--text-subtle)" key={href}>
                      <Icon className="shrink-0 opacity-70" size={16} />
                      <span className="truncate">{label}</span>
                      <span className="ml-auto rounded-md border border-(--line) px-1.5 py-0.5 text-[10.5px] font-semibold">Soon</span>
                    </li>
                  );
                }

                const current = active?.href === href;

                return (
                  <li key={href}>
                    <Link
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "group/nav relative flex h-9.5 items-center gap-2.5 rounded-lg px-2.5 text-sm font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
                        current ? "text-(--on-primary-soft)" : "text-(--text-muted) hover:bg-(--surface-2) hover:text-(--text)",
                      )}
                      href={href}
                      onClick={onNavigate}
                      {...prefetchProps(href)}
                    >
                      {current && (
                        <motion.span
                          className="absolute inset-0 rounded-lg bg-(--primary-soft)"
                          layoutId="app-nav-active"
                          transition={{ type: "spring", stiffness: 420, damping: 38 }}
                        />
                      )}
                      {current && <span aria-hidden="true" className="absolute top-2 bottom-2 left-0 w-0.75 rounded-full bg-(--primary-solid)" />}
                      <Icon className={cn("relative shrink-0 transition-transform duration-200", !current && "group-hover/nav:translate-x-0.5")} size={16} />
                      <span className="relative truncate">{label}</span>
                      {href === "/messages" && unreadTotal > 0 && (
                        <span className="relative ml-auto grid h-5 min-w-5 animate-in place-items-center rounded-full bg-(--primary-solid) px-1.5 text-[11px] font-bold text-(--on-primary) duration-200 zoom-in-50">
                          {unreadTotal > 99 ? "99+" : unreadTotal}<span className="sr-only"> unread messages</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

/** A dot on the menu button when the sidebar is hidden and messages are waiting. */
function MenuUnreadDot() {
  const { unreadTotal } = useChatInbox();
  return unreadTotal > 0 ? <span aria-label={`${unreadTotal} unread messages`} className="absolute top-1.5 right-1.5 size-2.5 animate-in rounded-full border-2 border-(--surface) bg-(--primary-solid) zoom-in-50" /> : null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/dashboard";
  const [menuOpen, setMenuOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const title = activeNavItem(pathname)?.label ?? "Skill-Verse";
  const fullBleed = pathname.startsWith("/messages");
  const firstPath = useRef(pathname);

  // Once the app is idle, load the common pages' data so they open without a skeleton.
  useEffect(() => warmUpPages(firstPath.current), []);

  return (
    <ChatInboxProvider>
      <ShellChromeContext value={setImmersive}>
      <div className="relative isolate min-h-svh bg-(--bg) text-(--text)">
        <LiveUpdates />
        <ReturnToCall pathname={pathname} />
        <div aria-hidden="true" className={cn("pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh", !fullBleed && "lg:left-64")}>
          <div className="absolute inset-0 bg-[radial-gradient(var(--line-strong)_1px,transparent_1px)] bg-size-[28px_28px] opacity-25" />
          <div className="absolute inset-x-0 top-0 h-72 bg-linear-to-b from-(--primary-soft) to-transparent opacity-60 dark:hidden" />
        </div>

        {!fullBleed && (
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-(--line) bg-(--surface) lg:block">
            <SidebarContent onNavigate={closeMenu} pathname={pathname} />
          </aside>
        )}

        <AnimatePresence>
          {menuOpen && (
            <div className={cn("fixed inset-0 z-60", !fullBleed && "lg:hidden")}>
              <motion.button
                animate={{ opacity: 1 }}
                aria-label="Close navigation"
                className="absolute inset-0 bg-(--overlay) backdrop-blur-[2px]"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                onClick={closeMenu}
                transition={{ duration: 0.2 }}
                type="button"
              />
              <motion.aside
                animate={{ x: 0 }}
                className="absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] rounded-r-2xl border-r border-(--line) bg-(--surface) shadow-(--shadow-lg)"
                exit={{ x: "-100%" }}
                initial={{ x: "-100%" }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <SidebarContent onNavigate={closeMenu} pathname={pathname} />
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        <div className={cn("min-w-0", !fullBleed && "lg:pl-64")}>
          <header className={cn("sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-(--line) bg-(--surface-glass) px-3 backdrop-blur-xl sm:h-16 sm:px-6", immersive && "max-md:hidden")}>
            <Button
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              // Phones use the tab bar's "More" instead, except in chats where the tab bar is hidden.
              className={cn("relative", !fullBleed && "hidden")}
              onClick={() => setMenuOpen((value) => !value)}
              size="icon"
              type="button"
              variant="ghost"
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
              {!menuOpen && <MenuUnreadDot />}
            </Button>
            {fullBleed ? (
              <Link aria-label="Dashboard" className="hidden rounded-lg lg:block" href="/dashboard">
                <Brand tile />
              </Link>
            ) : (
              <strong className="truncate pl-1 font-heading text-[17px] font-bold lg:hidden xl:block xl:text-sm xl:font-semibold xl:text-(--text-muted)">{title}</strong>
            )}
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <GlobalSearch />
              <NotificationBell />
              <AccountMenu />
            </div>
          </header>

          <main className={cn("animate-in duration-300 fade-in", fullBleed ? "overflow-hidden" : "mx-auto max-w-6xl px-4 pt-4 pb-28 slide-in-from-bottom-1 sm:px-6 sm:pt-6 lg:py-8")} key={pathname}>
            {children}
          </main>
          {/* Chats use the whole screen on phones, like a messaging app, so the tab bar steps aside there. */}
          {/* In chats the tab bar shows on the conversation list only, and only on phones. */}
          {(!fullBleed || !immersive) && <BottomNav className={fullBleed ? "md:hidden" : undefined} onMore={() => setMenuOpen(true)} pathname={pathname} />}
        </div>
      </div>
      </ShellChromeContext>
    </ChatInboxProvider>
  );
}
