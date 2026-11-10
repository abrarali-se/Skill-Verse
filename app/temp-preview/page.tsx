"use client";
// TEMP-PREVIEW: local-only. Delete after checking.
import { useState } from "react";
import { SessionsView } from "@/modules/peer-to-peer/components/sessions/sessions-view";
import { AppUserProvider } from "@/shared/auth/app-user-context";
import { CallExperience } from "@/shared/video-call/call-experience";
const user = { id: "u1", name: "Abrar Ali", email: "", initials: "AA", avatarUrl: null, username: "abrar", headline: "", location: "", bio: "", emailVerified: true, hasPassword: true, joinedAt: "", isAdmin: false, onboardingCompleted: true, usernameChangedAt: null };
export default function Page() {
  const [view, setView] = useState<"sessions" | "call">("sessions");
  return (
    <AppUserProvider user={user}>
      <div className="fixed top-1 left-1/2 z-[100] flex -translate-x-1/2 gap-1"><button className="rounded border bg-white px-2 text-black" id="tab-sessions" onClick={() => setView("sessions")} type="button">sessions</button><button className="rounded border bg-white px-2 text-black" id="tab-call" onClick={() => setView("call")} type="button">call</button></div>
      {view === "sessions" ? <div className="min-h-svh bg-(--bg) p-6 pt-10"><SessionsView /></div> : <CallExperience sessionId="s-live" />}
    </AppUserProvider>
  );
}
