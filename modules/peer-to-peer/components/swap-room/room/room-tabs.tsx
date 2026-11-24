"use client";

import { ErrorNote, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { cn } from "@/lib/utils";
import { type ChatMessage } from "@/shared/chat/chat";
import type { SwapRoomApi } from "../use-swap-room";
import { PANEL_TABS, PanelTab, RoomInfo } from "./room-shared";
import { PlanTab } from "./plan-tab";
import { SessionsTab } from "./sessions-tab";
import { SwapTrackTabs } from "../thread/swap-tracks-bar";
import { MediaTab } from "./media-tab";
import { ReviewTab } from "./review-tab";
import { SavedTab } from "./saved-tab";

export function RoomPanel({ id, info, api, tab, onTab, onSchedule, onShowInChat, mediaKey, pinned, savedKey, currentSwap, onPickSwap }: { id: string; info: RoomInfo; api: SwapRoomApi; tab: PanelTab; onTab: (tab: PanelTab) => void; onSchedule: () => void; onShowInChat: (messageId: string) => void; mediaKey: number; pinned: ChatMessage[]; savedKey: number; currentSwap: string | null; onPickSwap: (id: string) => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-(--page-cool)">
      <div className={cn("shrink-0 border-b border-(--line) bg-(--surface) p-3", id === "room-drawer" && "pr-12")}>
        {currentSwap && <SwapTrackTabs current={currentSwap} onPick={onPickSwap} tracks={api.room?.tracks ?? []} />}
        <SegmentedTabs id={id} label="Swap details" onChange={onTab} tabs={PANEL_TABS} value={tab} />
      </div>
      <div className="min-h-0 flex-1 animate-in overflow-y-auto p-3 duration-200 fade-in" key={tab}>
        {api.error && <ErrorNote message={api.error} />}
        {!api.room && !api.error && tab !== "Media" && tab !== "Saved" && <RowsSkeleton label="Loading the swap plan" rows={4} />}
        {api.room && tab === "Plan" && <PlanTab api={api} info={info} />}
        {api.room && tab === "Sessions" && <SessionsTab api={api} info={info} onSchedule={onSchedule} />}
        {tab === "Media" && <MediaTab info={info} onShowInChat={onShowInChat} refreshKey={mediaKey} />}
        {tab === "Saved" && <SavedTab info={info} onShowInChat={onShowInChat} pinned={pinned} refreshKey={savedKey} />}
        {api.room && tab === "Review" && <ReviewTab api={api} info={info} key={api.room.myReview?.updatedAt ?? "new"} />}
      </div>
    </div>
  );
}
