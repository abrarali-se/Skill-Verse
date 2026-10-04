"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/shared/icons";

export function ThemeToggle() {
    const [dark, setDark] = useState(false);

    useEffect(() => {
        const saved = localStorage.getItem("theme");
        if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
            setDark(true);
            document.documentElement.classList.add("dark");
        }
    }, []);

    function toggle() {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        localStorage.setItem("theme", next ? "dark" : "light");
    }

    return (
        <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#dce4df] bg-white text-[#718078] transition hover:border-[#50a97a] hover:text-[#2c8a5c] dark:border-[#2a3a32] dark:bg-[#162820] dark:text-[#8ed3ac] dark:hover:border-[#50a97a]"
        >
            <Icon name={dark ? "sun" : "moon"} size={16} />
        </button>
    );
}