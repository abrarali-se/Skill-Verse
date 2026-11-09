"use client";

import { useCallback, useEffect, useState } from "react";

import { hardNavigate } from "@/lib/hard-navigate";

/** Makes a JSON API caller. A lost session goes back to the given sign-in page. */
export function createApiFetch(signInPath: string) {
  return async function apiFetch<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
    const response = await fetch(url, {
      method: init?.method ?? "GET",
      cache: "no-store",
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
    });
    const result = await response.json().catch(() => null);

    if (response.status === 401) {
      hardNavigate(signInPath);
      throw new Error("Your session has ended.");
    }

    if (!response.ok) throw new Error(result?.error ?? "Something went wrong. Please try again.");

    return result as T;
  };
}

const loaders = new Set<() => Promise<void>>();

/**
 * Data already loaded in this tab, by key. Coming back to a page shows it at once,
 * and the page refreshes it quietly. Signing out reloads the page, which clears it.
 */
const cache = new Map<string, unknown>();
const MAX_CACHED = 80;

function remember(key: string | undefined, value: unknown) {
  if (!key) return;
  cache.delete(key);
  cache.set(key, value);
  if (cache.size > MAX_CACHED) cache.delete(cache.keys().next().value!);
}

/** Forgets cached data whose key starts with the prefix, so the next visit loads it fresh. */
export function forgetCached(prefix: string) {
  for (const key of [...cache.keys()]) if (key.startsWith(prefix)) cache.delete(key);
}

/** Reloads the data of everything on screen. */
export async function refreshData() {
  await Promise.all([...loaders].map((load) => load()));
}

/**
 * Loads data for a page, and keeps showing it while it refreshes.
 * With a key (usually the API url), a page you've seen before appears instantly
 * from memory and updates in the background, instead of loading again.
 */
export function useApiData<T>(load: () => Promise<T>, key?: string) {
  const [state, setState] = useState<{ key?: string; data: T | null }>(() => ({ key, data: key && cache.has(key) ? (cache.get(key) as T) : null }));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(() => !(key && cache.has(key)));

  // When the key changes (a new tab or filter), show what's remembered for it straight away.
  let data = state.data;
  if (state.key !== key) {
    data = key && cache.has(key) ? (cache.get(key) as T) : null;
    setState({ key, data });
    if (!data) setLoading(true);
  }

  const setData = useCallback(
    (next: T | null | ((current: T | null) => T | null)) => {
      setState((current) => {
        const value = typeof next === "function" ? (next as (current: T | null) => T | null)(current.data) : next;
        if (value !== null) remember(current.key, value);
        return { ...current, data: value };
      });
    },
    [],
  );

  const reload = useCallback(async () => {
    // Only show a loading state when there's nothing on screen yet.
    if (!(key && cache.has(key))) setLoading(true);
    try {
      const value = await load();
      remember(key, value);
      setState((current) => (current.key === key ? { key, data: value } : current));
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [load, key]);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    loaders.add(reload);

    return () => {
      window.clearTimeout(timer);
      loaders.delete(reload);
    };
  }, [reload]);

  return { data, setData, error, loading, reload };
}
