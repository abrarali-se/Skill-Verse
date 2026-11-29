"use client";

import { AlertTriangle, ArrowRight, Bell, Flag, ShieldCheck, UserPlus, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { adminFetch, useAdminData } from "@/lib/admin-api";
import { cn } from "@/lib/utils";
import { fetchNotifications, type NotificationKind, type NotificationRow } from "../sample-data";
import { formatDateTime } from "@/components/app-ui/primitives";

const KIND_ICONS: Record<NotificationKind, LucideIcon> = {
  Report: Flag,
  Security: AlertTriangle,
  Signup: UserPlus,
  Admin: ShieldCheck,
};

interface NotificationsValue {
  items: NotificationRow[] | null;
  error: string;
  loading: boolean;
  isRead: (id: string) => boolean;
  unreadCount: number;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const NotificationsContext = createContext<NotificationsValue | null>(null);

export function useNotifications() {
  const value = useContext(NotificationsContext);
  if (!value) throw new Error("useNotifications must be used inside NotificationsProvider");
  return value;
}

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { data, error, loading } = useAdminData(fetchNotifications);
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());

  const isRead = useCallback((id: string) => readIds.has(id) || Boolean(data?.find((item) => item.id === id)?.read), [data, readIds]);

  const markRead = useCallback(async (id: string) => {
    if (isRead(id)) return;

    try {
      await adminFetch<{ success: boolean }>("/api/admin/notifications", { method: "PATCH", body: { notificationId: id } });
      setReadIds((current) => new Set(current).add(id));
    } catch (readError) {
      console.error("Failed to mark notification as read.", readError);
      toast.error(readError instanceof Error ? readError.message : "Couldn't update this notification. Please try again.");
    }
  }, [isRead]);

  const markAllRead = useCallback(async () => {
    const ids = (data ?? []).filter((item) => !isRead(item.id)).map((item) => item.id);
    if (ids.length === 0) return;

    try {
      await adminFetch<{ success: boolean }>("/api/admin/notifications", { method: "PATCH", body: { all: true } });
      setReadIds((current) => new Set([...current, ...ids]));
    } catch (readError) {
      console.error("Failed to mark all notifications as read.", readError);
      toast.error(readError instanceof Error ? readError.message : "Couldn't update notifications. Please try again.");
    }
  }, [data, isRead]);

  const value = useMemo(
    () => ({
      items: data,
      error,
      loading,
      isRead,
      markRead,
      markAllRead,
      unreadCount: (data ?? []).filter((item) => !isRead(item.id)).length,
    }),
    [data, error, loading, isRead, markRead, markAllRead],
  );

  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function NotificationItem({ item, onSelect, compact }: { item: NotificationRow; onSelect?: () => void; compact?: boolean }) {
  const { isRead, markRead } = useNotifications();
  const Icon = KIND_ICONS[item.kind];
  const unread = !isRead(item.id);

  return (
    <Link
      className={cn("flex items-start gap-3 transition-colors duration-150 hover:bg-(--surface-2)", compact ? "rounded-lg p-2.5" : "px-5 py-3.5")}
      href={item.href}
      onClick={() => {
        markRead(item.id);
        onSelect?.();
      }}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
        <Icon size={15} />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <strong className={cn("text-[13.5px]", unread ? "font-bold" : "font-medium text-(--text-muted)")}>{item.title}</strong>
        <span className={cn("text-[13px] text-(--text-muted)", compact && "truncate")}>{item.detail}</span>
        <small className="text-xs text-(--text-subtle)">{safeFormatDateTime(item.createdAt)}</small>
      </span>
      {unread && <span aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-(--primary-solid)" />}
    </Link>
  );
}

function safeFormatDateTime(value: string) {
  return Number.isNaN(Date.parse(value)) ? "Unknown date" : formatDateTime(value);
}

const PREVIEW_COUNT = 4;

export function NotificationBell() {
  const { items, error, unreadCount, markAllRead } = useNotifications();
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

  return (
    <div className="sm:relative" ref={rootRef}>
      <Button
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={error && !items ? "Notifications unavailable" : unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
        className="relative"
        onClick={() => setOpen((value) => !value)}
        size="icon"
        title="Notifications"
        type="button"
        variant="ghost"
      >
        <Bell size={17} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-(--primary-solid) px-1 text-[10px] leading-none font-bold text-(--on-primary)">
            {unreadCount}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            aria-label="Notifications"
            className="absolute top-[calc(100%+6px)] right-4 left-4 z-40 rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-lg) sm:right-0 sm:left-auto sm:w-96"
            exit={{ opacity: 0, y: -4 }}
            initial={{ opacity: 0, y: -4 }}
            role="dialog"
            transition={{ duration: 0.16 }}
          >
            <header className="flex items-center justify-between gap-3 border-b border-(--line) px-4 py-3">
              <strong className="font-heading text-[15px] font-extrabold">Notifications</strong>
              <button
                className="rounded-md text-[13px] font-semibold text-(--primary-text) transition-opacity duration-150 hover:underline disabled:opacity-50 disabled:hover:no-underline"
                disabled={unreadCount === 0}
                onClick={markAllRead}
                type="button"
              >
                Mark all as read
              </button>
            </header>

            <div className="grid gap-0.5 p-1.5">
              {error && <p className="px-2.5 py-2 text-[13px] text-(--danger)" role="alert">{error}</p>}
              {(items ?? []).slice(0, PREVIEW_COUNT).map((item) => (
                <NotificationItem compact item={item} key={item.id} onSelect={() => setOpen(false)} />
              ))}
            </div>

            <Link
              className="group flex items-center justify-center gap-1.5 border-t border-(--line) py-3 text-[13.5px] font-semibold text-(--text) transition-colors duration-150 hover:bg-(--surface-2)"
              href="/admin/notifications"
              onClick={() => setOpen(false)}
            >
              View more
              <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" size={14} />
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
