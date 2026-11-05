import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getAppUser } from "@/lib/user-auth";
import { AppUserProvider } from "./_components/shell/app-user-context";
import { AppShell } from "./_components/shell/app-shell";

export const metadata: Metadata = {
  title: { default: "Skill-Verse", template: "%s | Skill-Verse" },
  robots: { index: false, follow: false },
};

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await getAppUser();
  if (!user) redirect("/login");

  return (
    <AppUserProvider user={user}>
      <AppShell>{children}</AppShell>
    </AppUserProvider>
  );
}
