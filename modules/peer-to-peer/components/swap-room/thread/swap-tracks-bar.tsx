"use client";

import { ArrowLeftRight, Check, Pause, Play, RotateCcw, Undo2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SwapAction, SwapTrack } from "@/modules/peer-to-peer/lib/swaps";

const pair = (track: SwapTrack) => `${track.youTeach} ⇄ ${track.youLearn}`;

interface Notice {
  id: string;
  tone: "info" | "warning";
  icon: typeof Pause;
  text: string;
  actions: { label: string; action: SwapAction; primary?: boolean; icon?: typeof Pause }[];
}

/** What needs a tap right now, for each skill swap with this person. */
function noticesFor(tracks: SwapTrack[], first: string): Notice[] {
  return tracks.flatMap((track): Notice[] => {
    if (track.state === "pending" && !track.byYou) {
      return [{ id: track.id, tone: "info", icon: ArrowLeftRight, text: `${first} wants to add another swap: you teach ${track.youTeach}, they teach ${track.youLearn}.`, actions: [{ label: "Accept", action: "accept", primary: true, icon: Check }, { label: "Decline", action: "reject", icon: X }] }];
    }
    if (track.state === "pending") return [{ id: track.id, tone: "info", icon: ArrowLeftRight, text: `Waiting for ${first} to accept ${pair(track)}.`, actions: [{ label: "Withdraw", action: "cancel" }] }];
    if (track.state === "paused" && track.byYou) {
      return [{ id: track.id, tone: "warning", icon: Pause, text: track.resumeAsked ? `${first} would like to carry on with ${pair(track)}.` : `You paused ${pair(track)}. New sessions wait until you resume.`, actions: [{ label: "Resume", action: "resume", primary: true, icon: Play }] }];
    }
    if (track.state === "paused") {
      return [{ id: track.id, tone: "warning", icon: Pause, text: track.resumeAsked ? `You asked ${first} to resume ${pair(track)}.` : `${first} paused ${pair(track)}.`, actions: track.resumeAsked ? [] : [{ label: "Ask to resume", action: "ask-resume", primary: true, icon: Play }] }];
    }
    if (track.state === "ended" && track.canUndo) return [{ id: track.id, tone: "warning", icon: Undo2, text: `You ended ${pair(track)}.`, actions: [{ label: "Undo", action: "undo-cancel", primary: true, icon: Undo2 }] }];
    if (track.state === "ended" && track.restart === "asked-by-them") {
      return [{ id: track.id, tone: "info", icon: RotateCcw, text: `${first} wants to restart ${pair(track)}, with its plan and past sessions.`, actions: [{ label: "Restart", action: "accept-restart", primary: true, icon: RotateCcw }, { label: "No thanks", action: "decline-restart" }] }];
    }
    if (track.state === "ended" && track.restart === "asked-by-you") return [{ id: track.id, tone: "info", icon: RotateCcw, text: `You asked ${first} to restart ${pair(track)}.`, actions: [] }];
    if (track.state === "ended" && track.restart === "can-ask") {
      return [{ id: track.id, tone: "info", icon: RotateCcw, text: `${pair(track)} ended. You can bring it back within 7 days.`, actions: [{ label: "Ask to restart", action: "restart", primary: true, icon: RotateCcw }] }];
    }
    return [];
  });
}

/** A slim bar per swap that needs attention: a new request, a pause, or a swap that can come back. */
export function SwapTracksBar({ tracks, partnerFirstName, busy, onAction }: { tracks: SwapTrack[]; partnerFirstName: string; busy: string | null; onAction: (track: SwapTrack, action: SwapAction) => void }) {
  const notices = noticesFor(tracks, partnerFirstName);
  return (
    <AnimatePresence initial={false}>
      {notices.map((notice) => {
        const track = tracks.find((item) => item.id === notice.id)!;
        const Icon = notice.icon;
        return (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="shrink-0 overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} key={`${notice.id}-${notice.text}`} transition={{ duration: 0.2 }}>
            <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2 sm:px-4", notice.tone === "warning" ? "border-(--warning)/25 bg-(--warning-soft)" : "border-(--primary-soft-line) bg-(--primary-soft)")}>
              <Icon className={cn("shrink-0", notice.tone === "warning" ? "text-(--warning)" : "text-(--primary-text)")} size={15} />
              <p className="min-w-0 flex-1 text-[13px] font-medium">{notice.text}</p>
              {notice.actions.length > 0 && (
                <span className="flex shrink-0 gap-1.5">
                  {notice.actions.map(({ label, action, primary, icon: ActionIcon }) => (
                    <Button className="h-8 px-3 text-[12.5px]" disabled={busy === track.id} key={action} onClick={() => onAction(track, action)} size="sm" type="button" variant={primary ? "default" : "outline"}>
                      {ActionIcon && <ActionIcon size={13} />} {label}
                    </Button>
                  ))}
                </span>
              )}
            </div>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}

/** Tabs above the plan, one per skill swap with this person, so each journey keeps its own goals and sessions. */
export function SwapTrackTabs({ tracks, current, onPick }: { tracks: SwapTrack[]; current: string; onPick: (id: string) => void }) {
  const shown = tracks.filter((track) => track.state !== "pending");
  if (shown.length < 2) return null;
  return (
    <div aria-label="Your swaps with this person" className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="tablist">
      {shown.map((track) => (
        <button
          aria-selected={track.id === current}
          className={cn("inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-semibold transition-colors duration-150", track.id === current ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) hover:border-(--primary-soft-line)")}
          key={track.id}
          onClick={() => onPick(track.id)}
          role="tab"
          type="button"
        >
          {track.state === "paused" && <Pause size={11} />}
          {track.state === "ended" && <span className="size-1.5 rounded-full bg-current opacity-60" />}
          {pair(track)}
        </button>
      ))}
    </div>
  );
}
