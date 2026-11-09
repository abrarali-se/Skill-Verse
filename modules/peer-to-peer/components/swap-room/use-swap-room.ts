"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import type { Side, SwapRoomData } from "@/modules/peer-to-peer/lib/swap-room";

const RELOAD_DELAY_MS = 200;

export interface NewMeeting {
  teacher: Side;
  topic: string;
  startsAt: string;
  minutes: number;
  note?: string;
}

/** The plan, sessions and reviews of one swap, kept live for both people. */
export function useSwapRoom(conversationId: string, swapRequestId: string | null) {
  const [room, setRoom] = useState<SwapRoomData | null>(null);
  const [error, setError] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const url = `/api/chat/${conversationId}/room`;

  const load = useCallback(async () => {
    try {
      setRoom(await appFetch<SwapRoomData>(url));
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load the swap plan.");
    }
  }, [url]);

  const reload = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void load(), RELOAD_DELAY_MS);
  }, [load]);

  useEffect(() => {
    if (!swapRequestId) return;

    const first = window.setTimeout(() => void load(), 0);
    const supabase = createClient();
    const filter = `swap_request_id=eq.${swapRequestId}`;
    const channel = supabase
      .channel(`room:${swapRequestId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "swap_goals", filter }, reload)
      .on("postgres_changes", { event: "*", schema: "public", table: "swap_meetings", filter }, reload)
      .subscribe();

    return () => {
      window.clearTimeout(first);
      window.clearTimeout(timer.current);
      void supabase.removeChannel(channel);
    };
  }, [swapRequestId, load, reload]);

  /** Sends a change, applies it on screen at once, and puts it back if the server refuses. */
  const change = useCallback(
    async (method: "POST" | "PATCH", body: Record<string, unknown>, optimistic?: (current: SwapRoomData) => SwapRoomData) => {
      const before = room;
      if (optimistic && room) setRoom(optimistic(room));

      try {
        await appFetch(url, { method, body });
        reload();
        return true;
      } catch (changeError) {
        if (before) setRoom(before);
        toast.error(changeError instanceof Error ? changeError.message : "That didn't work.");
        return false;
      }
    },
    [room, url, reload],
  );

  return {
    room,
    error,
    addGoal: (teacher: Side, title: string) =>
      change("POST", { kind: "goal", teacher, title }, (current) => ({
        ...current,
        goals: [...current.goals, { id: `local-${crypto.randomUUID()}`, teacher, title, done: false, createdAt: new Date().toISOString() }],
      })),
    toggleGoal: (goalId: string, done: boolean) =>
      change("PATCH", { kind: "goal", goalId, done }, (current) => ({ ...current, goals: current.goals.map((goal) => (goal.id === goalId ? { ...goal, done } : goal)) })),
    removeGoal: (goalId: string) =>
      change("PATCH", { kind: "goal", goalId, remove: true }, (current) => ({ ...current, goals: current.goals.filter((goal) => goal.id !== goalId) })),
    proposeMeeting: (meeting: NewMeeting) => change("POST", { kind: "meeting", ...meeting }),
    answerMeeting: (meetingId: string, action: "accept" | "decline" | "cancel" | "complete") =>
      change("PATCH", { kind: "meeting", meetingId, action }, (current) => ({
        ...current,
        meetings: current.meetings.map((meeting) =>
          meeting.id === meetingId ? { ...meeting, status: ({ accept: "confirmed", decline: "declined", cancel: "cancelled", complete: "completed" } as const)[action] } : meeting,
        ),
      })),
    saveReview: (stars: number, body: string) => change("POST", { kind: "review", stars, body }),
  };
}

export type SwapRoomApi = ReturnType<typeof useSwapRoom>;
