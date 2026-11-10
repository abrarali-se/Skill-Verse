import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AppUserProvider } from "@/shared/auth/app-user-context";
import { getAppUser } from "@/shared/auth/user-auth";
import { CallExperience } from "@/shared/video-call/call-experience";

export const metadata: Metadata = {
  title: "Call | Skill-Verse",
  robots: { index: false, follow: false },
};

/** The full-screen call room, outside the app shell so the video gets the whole screen. */
export default async function CallPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!user) redirect(`/login?next=/call/${encodeURIComponent(id)}`);

  return (
    <AppUserProvider user={user}>
      <CallExperience sessionId={decodeURIComponent(id)} />
    </AppUserProvider>
  );
}
