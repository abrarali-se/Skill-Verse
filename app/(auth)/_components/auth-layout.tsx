"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { AuthHeading } from "@/components/shared/auth-heading";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { AUTH_SCREEN_META, type AuthScreen } from "@/types/auth";
import { StoryPanel } from "./story-panel";

const AUTH_SCREENS: AuthScreen[] = [
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "signup-success",
  "error",
];

function getAuthScreen(pathname: string | null): AuthScreen {
  const segment = pathname?.split("/").filter(Boolean).at(-1);

  if (segment && AUTH_SCREENS.includes(segment as AuthScreen)) {
    return segment as AuthScreen;
  }

  return "login";
}

export function AuthLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const screen = getAuthScreen(pathname);
  const meta = AUTH_SCREEN_META[screen];

  return (
    <div className="au-shell">
      <StoryPanel screen={screen} />

      <main className="au-main">
        <header className="au-topbar">
          <Link href="/" aria-label="Skill-Verse home" className="au-topbar-brand">
            <Brand tile />
          </Link>
          <ThemeToggle />
        </header>

        <div className="au-page sv-page" data-screen={screen} key={pathname}>
          <AuthHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} />
          {children}
        </div>
      </main>
    </div>
  );
}
