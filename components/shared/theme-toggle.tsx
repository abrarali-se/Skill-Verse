"use client"

import { Laptop, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Prevent hydration mismatch
useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="h-9 w-26 rounded-full border border-border/50 bg-background" />
    )
  }

  return (
    <Tabs 
      value={theme} 
      onValueChange={setTheme} 
      className="w-auto"
    >
      <TabsList className="flex h-9 items-center gap-1 rounded-full border border-border/50 bg-background/50 p-1 backdrop-blur-sm">
        <TabsTrigger
          value="light"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 data-[state=active]:bg-muted data-[state=active]:shadow-sm",
            "hover:bg-muted/50 hover:text-foreground"
          )}
          aria-label="Light theme"
        >
          <Sun className="h-4 w-4" />
        </TabsTrigger>
        
        <TabsTrigger
          value="dark"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 data-[state=active]:bg-muted data-[state=active]:shadow-sm",
            "hover:bg-muted/50 hover:text-foreground"
          )}
          aria-label="Dark theme"
        >
          <Moon className="h-4 w-4" />
        </TabsTrigger>

        <TabsTrigger
          value="system"
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-full transition-all duration-300 data-[state=active]:bg-muted data-[state=active]:shadow-sm",
            "hover:bg-muted/50 hover:text-foreground"
          )}
          aria-label="System theme"
        >
          <Laptop className="h-4 w-4" />
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}