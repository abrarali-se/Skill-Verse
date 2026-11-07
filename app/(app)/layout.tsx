import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { getAppUser } from "@/lib/user-auth";
import { AppUserProvider } from "./_components/shell/app-user-context";
import { AppShell } from "./_components/shell/app-shell";
import { ShellSkeleton } from "./_components/shell/shell-skeleton";

export const metadata: Metadata = {
  title: { default: "Skill-Verse", template: "%s | Skill-Verse" },
  robots: { index: false, follow: false },
};

async function SignedInApp({ children }: { children: ReactNode }) {
  const user = await getAppUser();
  if (!user) redirect("/login");

  return (
    <AppUserProvider user={user}>
      <AppShell>{children}</AppShell>
    </AppUserProvider>
  );
}

/** The layout appears at once, and fills in when the account has loaded. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <SignedInApp>{children}</SignedInApp>
    </Suspense>
  );
}
