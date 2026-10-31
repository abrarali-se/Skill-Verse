"use client";

import { usePathname } from "next/navigation";
import { Brand } from "@/components/shared/brand";
import { AuthHeading } from "@/components/shared/auth-heading";
import { cn } from "@/lib/utils";
import { AUTH_SCREEN_META } from "@/types/auth";
import type { AuthScreen } from "@/types/auth";
import { StoryPanel } from "./story-panel";

const AUTH_SCREENS: AuthScreen[] = [
  "login",
  "signup",
  "forgot-password",
  "verify-link",
  "reset-password",
  "signup-success",
];

function getAuthScreen(pathname: string | null): AuthScreen {
  if (!pathname) return "login";

  const segment = pathname.split("/").filter(Boolean).at(-1);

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
    <main className={`auth-shell auth-screen-${screen} grid min-h-svh lg:grid-cols-[minmax(390px,0.92fr)_minmax(0,1.08fr)] xl:grid-cols-[minmax(480px,0.92fr)_minmax(0,1.08fr)]`}>
      <StoryPanel screen={screen} />

      <section className="auth-panel relative flex min-h-svh items-center justify-center overflow-hidden bg-auth-background px-4.75 py-13 sm:px-[7%] lg:px-[7%] dark:bg-auth-background">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_100%_0%,var(--auth-glow),transparent_26%)]"
        />

        <div className="auth-mobile-header fixed left-0 right-0 top-0 z-50 flex h-18 items-center justify-between border-b border-auth-border-soft bg-auth-surface/90 px-4.75 backdrop-blur-md sm:px-[7%] lg:hidden dark:border-auth-border-soft dark:bg-auth-background/90">
          <Brand />

          <span className="text-[10px] font-bold uppercase tracking-[0.8px] text-auth-muted">
            Member access
          </span>
        </div>

        <div
          className={cn(
            "auth-content relative z-10 w-full pt-23 lg:pt-0",
            screen === "signup" ? "max-w-135" : "max-w-111.25",
          )}
        >
          <div className={cn("auth-card", screen === "signup" && "auth-card-signup")}>
            <AuthHeading eyebrow={meta.eyebrow} title={meta.title} description={meta.description} />
            {children}
          </div>
        </div>
      </section>
    </main>
  );
}
