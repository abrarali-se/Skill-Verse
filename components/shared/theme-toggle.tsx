"use client"

import { Laptop, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { withViewTransition } from "@/components/shared/motion"

const OPTIONS = [
  { value: "light", label: "Light theme", icon: Sun },
  { value: "dark", label: "Dark theme", icon: Moon },
  { value: "system", label: "System theme", icon: Laptop },
]

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )

  if (!mounted) {
    return <div aria-hidden="true" className="theme-toggle-placeholder" />
  }

  const index = Math.max(OPTIONS.findIndex((option) => option.value === theme), 0)

  return (
    <div
      className="theme-toggle"
      role="radiogroup"
      aria-label="Colour theme"
      style={{ "--index": index } as React.CSSProperties}
    >
      <span aria-hidden="true" className="theme-toggle-thumb" />
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          aria-label={label}
          title={label}
          onClick={() => withViewTransition(() => setTheme(value))}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  )
}
