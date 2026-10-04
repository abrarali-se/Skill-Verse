"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Icon } from "@/components/shared/icons";

const THEME_CHANGE_EVENT = "sv-theme-change";

function subscribeToTheme(callback: () => void) {
    window.addEventListener(THEME_CHANGE_EVENT, callback);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, callback);
}

function getThemeSnapshot() {
    return document.documentElement.classList.contains("dark");
}

function getServerThemeSnapshot() {
    return false;
}

export function ThemeToggle() {
    const dark = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);

    return (
        <button
            onClick={toggle}
            aria-label={`Switch to ${dark ? "light" : "dark"} theme`}
            aria-pressed={dark}
            title={`Switch to ${dark ? "light" : "dark"} theme`}
            className="grid h-10 w-10 place-items-center rounded-full border border-[#d5e1da] bg-white text-[#35664e] shadow-sm transition-colors hover:border-[#50a97a] hover:text-[#247b50] dark:border-[#2a3a32] dark:bg-[#10251b] dark:text-[#8ed3ac] dark:hover:border-[#50a97a]"
        >
            <Icon name={dark ? "sun" : "moon"} size={18} />
        </button>
    );
}

export function ThemeInitializer() {
    useEffect(() => {
        const saved = localStorage.getItem("sv-theme");
        const useDarkTheme = saved
            ? saved === "dark"
            : window.matchMedia("(prefers-color-scheme: dark)").matches;
        document.documentElement.classList.toggle("dark", useDarkTheme);
        window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
    }, []);

    return (
        null
    );
}

function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("sv-theme", next ? "dark" : "light");
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}