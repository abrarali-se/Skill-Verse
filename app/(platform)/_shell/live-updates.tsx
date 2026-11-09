"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { refreshData } from "@/lib/api-client";
import { createClient } from "@/lib/supabase/client";
import { useAppUser } from "@/shared/auth/app-user-context";

const PRESENCE_EVERY_MS = 60 * 1000;

/**
 * Keeps every screen current without reloading.
 * Each swap event creates a notification for the person it affects. This listens for
 * new ones, shows a toast, and reloads the data on screen. It also marks the user online.
 */
export function LiveUpdates() {
  const user = useAppUser();

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, (payload) => {
        const row = payload.new as { title?: string; body?: string; type?: string };
        // While chatting, the swap room already shows session changes live.
        const quiet = window.location.pathname.startsWith("/messages") && /^(chat_|session_|review_)/.test(row.type ?? "");
        if (row.title && !quiet) toast(row.title, { description: row.body });
        if (!quiet) void refreshData();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user.id]);

  useEffect(() => {
    function ping() {
      if (document.visibilityState === "visible") void fetch("/api/me/presence", { method: "POST" }).catch(() => undefined);
    }

    ping();
    const timer = window.setInterval(ping, PRESENCE_EVERY_MS);
    document.addEventListener("visibilitychange", ping);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);

  return null;
}
