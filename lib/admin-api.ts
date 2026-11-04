"use client";

import { useCallback, useEffect, useState } from "react";

import { hardNavigate } from "@/lib/hard-navigate";

/** Calls an admin API route. A lost session goes back to the admin sign-in. */
export async function adminFetch<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const response = await fetch(url, {
    method: init?.method ?? "GET",
    cache: "no-store",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const result = await response.json().catch(() => null);

  if (response.status === 401) {
    hardNavigate("/admin");
    throw new Error("Your session has ended.");
  }

  if (!response.ok) throw new Error(result?.error ?? "Something went wrong. Please try again.");

  return result as T;
}

const loaders = new Set<() => Promise<void>>();

/** Reloads the data of everything on screen. The top bar's refresh button calls this. */
export async function refreshAdminData() {
  await Promise.all([...loaders].map((load) => load()));
}

/** Loads data for a page, and keeps showing it while it refreshes. */
export function useAdminData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await load());
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    loaders.add(reload);

    return () => {
      window.clearTimeout(timer);
      loaders.delete(reload);
    };
  }, [reload]);

  return { data, error, loading, reload };
}
