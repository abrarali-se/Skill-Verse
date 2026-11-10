"use client";

import { useState } from "react";

import { useAppUser } from "@/shared/auth/app-user-context";
import { CallFeedback } from "./call-feedback";
import { CallLobby } from "./call-lobby";
import { CallRoom, type CallSummary } from "./call-room";
import { sampleCallSession } from "./sample-data";
import { useLocalMedia } from "./use-local-media";

const MIRROR_KEY = "sv-call-mirror";

function readMirror() {
  try {
    return window.localStorage.getItem(MIRROR_KEY) !== "0";
  } catch {
    return true;
  }
}

/**
 * A whole call: the lobby to check your camera, the call itself, then feedback.
 * Your camera, microphone and screen share are real. The other person is sample data
 * until the call backend is connected.
 */
export function CallExperience({ sessionId }: { sessionId: string }) {
  const user = useAppUser();
  const media = useLocalMedia();
  const [session] = useState(() => sampleCallSession(sessionId, Date.now()));
  const [stage, setStage] = useState<"lobby" | "call" | "ended">("lobby");
  const [summary, setSummary] = useState<CallSummary | null>(null);
  const [mirror, setMirrorState] = useState(() => (typeof window === "undefined" ? true : readMirror()));

  function setMirror(value: boolean) {
    setMirrorState(value);
    try {
      window.localStorage.setItem(MIRROR_KEY, value ? "1" : "0");
    } catch {
      // The choice lasts until the page reloads.
    }
  }

  if (stage === "ended" && summary) {
    return (
      <CallFeedback
        onRejoin={() => {
          media.retry();
          setStage("call");
        }}
        session={session}
        summary={summary}
      />
    );
  }

  if (stage === "call") {
    return (
      <CallRoom
        media={media}
        mirror={mirror}
        onLeave={(result) => {
          media.stopAll();
          setSummary(result);
          setStage("ended");
        }}
        onMirror={setMirror}
        session={session}
        userInitials={user.initials}
        userName={user.name.split(" ")[0]}
      />
    );
  }

  return <CallLobby media={media} mirror={mirror} onJoin={() => setStage("call")} onMirror={setMirror} session={session} userInitials={user.initials} userName={user.name} />;
}
