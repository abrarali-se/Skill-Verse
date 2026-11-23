"use client";

import { ArrowDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Modal } from "@/components/app-ui/modal";
import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { errorMessage } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { planProgress } from "@/modules/peer-to-peer/lib/swap-room";
import { isAiPrompt } from "@/shared/ai/ai";
import { useAppUser } from "@/shared/auth/app-user-context";
import { DELETE_FOR_EVERYONE_MS, EDIT_WINDOW_MS, messagePreview, type ConversationSummary, type ReportReason } from "@/shared/chat/chat";
import { Composer, copyText, ReportForm, type Draft, type LocalMessage, type MessageAction } from "@/shared/chat/chat-parts";
import { CHAT_WALLPAPERS, setAiVisibility, toggleMutedChat, useChatPrefs } from "@/shared/chat/chat-prefs";
import { ImageViewer, type ViewerImage } from "@/shared/chat/image-viewer";
import { AiVisibilityDialog, AiVisibilitySettings } from "./ai-parts";
import { AiPanel } from "./ai-panel";
import { RoomPanel, ScheduleForm, type RoomInfo } from "./room-panel";
import { MessageList } from "./thread/message-list";
import { SidePanelFrame } from "./thread/side-panel-frame";
import { FocusGoalsBar, PinnedBar, SearchBar, SelectionBar, SessionNotice } from "./thread/thread-bars";
import { ClosedChatBar, DeleteMessagesModal, MessageInfoModal, WallpaperSheet } from "./thread/thread-dialogs";
import { ThreadHeader } from "./thread/thread-header";
import { buildTimeline } from "./thread/thread-utils";
import { useAiInChat } from "./thread/use-ai-in-chat";
import { useChatLive } from "./thread/use-chat-live";
import { useChatScroll } from "./thread/use-chat-scroll";
import { useMessageActions } from "./thread/use-message-actions";
import { useChatSearch, useMessageSelection } from "./thread/use-search-and-select";
import { useSidePanel } from "./thread/use-side-panel";
import { useChatAi } from "./use-chat-ai";
import { useSwapRoom } from "./use-swap-room";

export { prefetchThread } from "./thread/thread-utils";

interface ThreadProps {
  summary: ConversationSummary;
  onBack: () => void;
  onRead: (conversationId: string) => void;
  onChanged: () => void;
}

/**
 * One swap chat: messages, the swap plan and the AI side panel.
 * The work is done by the hooks and parts in ./thread; this file connects them.
 */
export function ChatThread({ summary, onBack, onRead, onChanged }: ThreadProps) {
  const user = useAppUser();
  const now = useNow();
  const prefs = useChatPrefs();
  const { id, person } = summary;
  const firstName = person.name.split(" ")[0];
  const open = summary.state === "open";
  const hasSwap = Boolean(summary.swapRequestId);
  const muted = prefs.muted.includes(id);

  const rootRef = useRef<HTMLDivElement>(null);
  const room = useSwapRoom(id, summary.swapRequestId);
  const ai = useChatAi(id);
  const panel = useSidePanel(rootRef);
  const live = useChatLive({ conversationId: id, userId: user.id, onRead, onChanged });
  const { scrollerRef, loadingOlder, loadOlder, handleScroll, jumpToLatest, jumpTo, highlight } = useChatScroll(id, live, () => !panel.isWide && panel.toggle(false));
  const actions = useMessageActions({ conversationId: id, userId: user.id, partnerId: person.id, live, onChanged });
  const aiChat = useAiInChat({ conversationId: id, userId: user.id, partnerFirstName: firstName, chatOpen: open, visibilityPref: prefs.aiVisibility, ai, live, actions });
  const search = useChatSearch(live.messages, (messageId) => void jumpTo(messageId));
  // Private @ai questions and answers aren't chat messages, so they bring the chat down themselves.
  const privateAiCount = ai.inline.length;
  useEffect(() => {
    if (privateAiCount || aiChat.answering) jumpToLatest();
    // Only when a private exchange is added or starts being answered.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [privateAiCount, aiChat.answering]);
  const selection = useMessageSelection(live.messages);

  const [replyTo, setReplyTo] = useState<LocalMessage | null>(null);
  const [editing, setEditing] = useState<LocalMessage | null>(null);
  const [infoFor, setInfoFor] = useState<LocalMessage | null>(null);
  const [deleting, setDeleting] = useState<LocalMessage[] | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [pinIndex, setPinIndex] = useState(0);
  const [savedKey, setSavedKey] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [report, setReport] = useState<{ message: LocalMessage | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);

  const aiReady = Boolean(ai.data?.limits.configured && ai.data.limits.assistantEnabled);
  const messages = live.messages;
  const timeline = useMemo(() => (messages ? buildTimeline(messages, ai.inline, id, live.hasMore) : []), [messages, ai.inline, id, live.hasMore]);
  const goals = room.room?.goals ?? [];
  const meetings = room.room?.meetings ?? [];
  const nextMeeting = meetings.filter((meeting) => meeting.status === "confirmed" && new Date(meeting.startsAt).getTime() > now - meeting.minutes * 60_000).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0] ?? null;
  const needsReply = meetings.find((meeting) => meeting.status === "proposed" && !meeting.proposedByMe) ?? null;
  const panelView = hasSwap && panel.isOpen ? panel.view : null;
  const avatar = <PersonAvatar person={person} size="sm" />;
  const info: RoomInfo = { conversationId: id, partnerName: person.name, youTeach: summary.youTeach, youLearn: summary.youLearn, open };
  const wallpaperClass = (CHAT_WALLPAPERS.find((item) => item.id === prefs.wallpaper) ?? CHAT_WALLPAPERS[0]).className;
  const viewerImages: ViewerImage[] = (messages ?? []).filter((item) => item.type === "image" && item.mediaUrl && !item.deleted && !item.pending).map((item) => ({ id: item.id, url: item.mediaUrl!, caption: item.content, createdAt: item.createdAt, by: item.mine ? "You" : person.name }));

  const canEdit = (message: LocalMessage) => open && message.mine && message.type === "text" && !message.deleted && now - new Date(message.createdAt).getTime() < EDIT_WINDOW_MS;
  const canDeleteForEveryone = (items: LocalMessage[]) => items.length > 0 && items.every((item) => item.mine && !item.deleted && now - new Date(item.createdAt).getTime() < DELETE_FOR_EVERYONE_MS);

  function send(draft: Draft) {
    setReplyTo(null);
    if (draft.type === "text" && aiReady && isAiPrompt(draft.content)) aiChat.ask(draft.content);
    else actions.send(draft);
  }

  async function pin(message: LocalMessage, pinned: boolean) {
    if (await actions.setPin(message, pinned)) {
      setPinIndex(0);
      setSavedKey((key) => key + 1);
    }
  }

  async function star(items: LocalMessage[], starred: boolean) {
    if (await actions.setStars(items, starred)) setSavedKey((key) => key + 1);
  }

  function handleAction(action: MessageAction, message: LocalMessage) {
    if (action === "reply") {
      setEditing(null);
      setReplyTo(message);
    }
    if (action === "edit") {
      setReplyTo(null);
      setEditing(message);
    }
    if (action === "copy") void copyText(message.content, "Message copied.");
    if (action === "select") selection.start(message);
    if (action === "delete") setDeleting([message]);
    if (action === "report") setReport({ message });
    if (action === "pin") void pin(message, !message.pinnedAt);
    if (action === "star") void star([message], !message.starred);
    if (action === "info") setInfoFor(message);
  }

  function copySelected() {
    const lines = selection.items.filter((item) => item.content).map((item) => `${item.mine ? "You" : firstName} (${new Date(item.createdAt).toLocaleString()}): ${item.content}`);
    void copyText(lines.join("\n"), lines.length === 1 ? "Message copied." : `${lines.length} messages copied.`);
    selection.clear();
  }

  function deleteMessages(scope: "me" | "everyone") {
    const items = deleting ?? [];
    setDeleting(null);
    selection.clear();
    void actions.remove(items, scope);
  }

  function saveEdit(content: string) {
    const target = editing;
    setEditing(null);
    if (target) void actions.saveEdit(target, content);
  }

  async function sendReport(reason: ReportReason, details: string) {
    try {
      await appFetch("/api/reports", { method: "POST", body: { userId: person.id, reason, description: details, conversationId: id, messageId: report?.message?.id } });
      setReport(null);
      toast.success("Your report was sent. An admin will review it.");
    } catch (reportError) {
      toast.error(errorMessage(reportError, "Your report couldn't be sent."));
    }
  }

  function toggleBlock() {
    const blocked = summary.state === "blocked_by_you";
    setConfirm({
      title: blocked ? `Unblock ${person.name}?` : `Block ${person.name}?`,
      description: blocked ? "You'll be able to message each other again while your swap is active." : "Neither of you can send messages, and you won't see each other in matches. They aren't told. You can unblock at any time.",
      confirmLabel: blocked ? "Unblock" : "Block",
      danger: !blocked,
      onConfirm: async () => {
        await appFetch(`/api/people/${person.id}/block`, { method: blocked ? "DELETE" : "POST" });
        toast.success(blocked ? `${firstName} was unblocked.` : `${firstName} was blocked.`);
        onChanged();
      },
    });
  }

  function toggleMute() {
    const nowMuted = toggleMutedChat(id);
    toast.success(nowMuted ? `Notifications from ${firstName} are muted on this device.` : `Notifications from ${firstName} are on.`);
  }

  function openSearch() {
    selection.clear();
    search.setOpen(true);
  }

  const thinkingLabel = aiChat.answering ? "Skill-Verse AI is answering" : live.partnerAiThinking ? `Skill-Verse AI is answering ${firstName}` : null;

  return (
    <div className={cn("flex h-full min-w-0", panel.resizing && "cursor-col-resize select-none")} ref={rootRef}>
      <section aria-label={`Chat with ${person.name}`} className="relative flex h-full min-w-0 flex-1 flex-col">
        {selection.selected && (
          <SelectionBar
            allStarred={selection.items.length > 0 && selection.items.every((item) => item.starred)}
            canCopy={selection.items.some((item) => item.content)}
            count={selection.selected.size}
            onCancel={selection.clear}
            onCopy={copySelected}
            onDelete={() => setDeleting(selection.items)}
            onStar={() => {
              void star(selection.items, !selection.items.every((item) => item.starred));
              selection.clear();
            }}
          />
        )}
        {search.open && !selection.selected && (
          <SearchBar matchCount={search.matches.length} matchIndex={search.current} onClose={search.close} onStep={search.step} onTerm={search.changeTerm} searching={search.searching} term={search.term} />
        )}
        <ThreadHeader
          avatar={avatar}
          hidden={Boolean(selection.selected || search.open)}
          menu={{
            onProfile: () => setProfileOpen(true),
            onReport: () => setReport({ message: null }),
            onBlock: toggleBlock,
            onSchedule: () => setScheduling(true),
            onReview: () => panel.openTab("Review"),
            onSearch: openSearch,
            onSaved: () => panel.openTab("Saved"),
            onMute: toggleMute,
            onWallpaper: () => setWallpaperOpen(true),
            onAiSettings: () => setAiSettingsOpen(true),
          }}
          muted={muted}
          onBack={onBack}
          onTogglePanel={panel.toggleView}
          panelView={panelView}
          planPercent={planProgress(goals).percent}
          sessionNeedsReply={Boolean(needsReply)}
          summary={summary}
          typing={live.typing}
        />

        {live.pinned.length > 0 && (
          <PinnedBar
            canUnpin={open}
            index={pinIndex}
            onShow={(message) => {
              void jumpTo(message.id);
              setPinIndex((value) => value + 1);
            }}
            onUnpin={(message) => void pin(message, false)}
            pinned={live.pinned}
          />
        )}
        {hasSwap && <FocusGoalsBar canEdit={open} goals={goals} onDone={(goalId) => void room.toggleGoal(goalId, true)} partnerFirstName={firstName} />}
        <SessionNotice needsReply={needsReply} next={nextMeeting} onOpen={() => panel.openTab("Sessions")} partnerFirstName={firstName} />

        <div className="relative min-h-0 flex-1">
          <div aria-label="Messages" className={cn("h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2.5 py-2 transition-colors duration-300 sm:px-4 sm:py-3", wallpaperClass)} onScroll={handleScroll} ref={scrollerRef} role="log">
            {live.error && <ErrorNote message={live.error} />}
            {!messages && !live.error && <RowsSkeleton label="Loading messages" rows={4} />}
            {messages && (
              <MessageList
                avatar={avatar}
                canEdit={canEdit}
                handlers={{
                  onAction: handleAction,
                  onJumpTo: (messageId) => void jumpTo(messageId),
                  onOpenImage: (message) => setViewerId(message.id),
                  onReact: (message, emoji) => void actions.react(message, emoji),
                  onRetry: actions.retry,
                  onToggleSelect: selection.toggle,
                  onDeleteAi: (message) => (message.aiPrivate ? void ai.remove(message.aiPrivate.exchangeId, "answer") : setDeleting([message])),
                  onShareAi: (exchangeId) => void aiChat.shareInline(exchangeId),
                }}
                hasMore={live.hasMore}
                highlightIds={[highlight, search.activeId]}
                loadingOlder={loadingOlder}
                onLoadOlder={() => void loadOlder()}
                searchTerm={search.searching ? search.term : undefined}
                selected={selection.selected}
                summary={summary}
                thinkingLabel={thinkingLabel}
                timeline={timeline}
                typing={live.typing}
              />
            )}
          </div>

          <AnimatePresence>
            {live.away && (
              <motion.button
                animate={{ opacity: 1, y: 0 }}
                className={cn("absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-(--shadow-md) transition-colors duration-150", live.unseen ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) hover:bg-(--surface-2)")}
                exit={{ opacity: 0, y: 6 }}
                initial={{ opacity: 0, y: 6 }}
                onClick={jumpToLatest}
                transition={{ duration: 0.16 }}
                type="button"
              >
                <ArrowDown size={13} /> {live.unseen ? `${live.unseen} new ${live.unseen === 1 ? "message" : "messages"}` : "Latest messages"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {open ? (
          <Composer
            ai={{ enabled: aiReady, hint: aiChat.hint }}
            draftKey={id}
            editing={editing ? { id: editing.id, content: editing.content } : null}
            key={editing?.id ?? "new"}
            name={firstName}
            onCancelEdit={() => setEditing(null)}
            onCancelReply={() => setReplyTo(null)}
            onSaveEdit={saveEdit}
            onSchedule={hasSwap ? () => setScheduling(true) : undefined}
            onSend={send}
            onTyping={live.sendTyping}
            reply={replyTo ? { id: replyTo.id, name: replyTo.mine ? "You" : firstName, preview: messagePreview(replyTo) || "Photo" } : null}
          />
        ) : (
          <ClosedChatBar onUnblock={toggleBlock} summary={summary} />
        )}
      </section>

      <SidePanelFrame available={hasSwap} label={panel.view === "ai" ? "Skill-Verse AI" : "Swap plan"} panel={panel}>
        {(inDrawer) =>
          panel.view === "ai" ? (
            <AiPanel ai={ai} inDrawer={inDrawer} onClose={() => panel.toggle(false)} onShared={aiChat.postShared} open={open} partnerName={person.name} />
          ) : (
            <RoomPanel api={room} id={inDrawer ? "room-drawer" : "room-panel"} info={info} mediaKey={live.mediaKey} onSchedule={() => setScheduling(true)} onShowInChat={(messageId) => void jumpTo(messageId)} onTab={panel.setTab} pinned={live.pinned} savedKey={savedKey} tab={panel.tab} />
          )
        }
      </SidePanelFrame>

      <WallpaperSheet current={prefs.wallpaper} onClose={() => setWallpaperOpen(false)} open={wallpaperOpen} />
      <PersonDrawer onClose={() => setProfileOpen(false)} onRequest={() => setProfileOpen(false)} personId={profileOpen ? person.id : null} />

      <Modal description={`${firstName} gets it in the chat and can accept or decline.`} wide onClose={() => setScheduling(false)} open={scheduling} title="Schedule a session">
        {scheduling && (
          <ScheduleForm
            goals={goals}
            info={info}
            onClose={() => setScheduling(false)}
            onSubmit={async (meeting) => {
              const done = await room.proposeMeeting(meeting);
              if (done) panel.setTab("Sessions");
              return done;
            }}
          />
        )}
      </Modal>

      <Modal description="Reports go to the Skill-Verse admin team." onClose={() => setReport(null)} open={Boolean(report)} title={report?.message ? "Report this message" : `Report ${person.name}`}>
        <ReportForm aboutMessage={Boolean(report?.message)} name={firstName} onClose={() => setReport(null)} onSubmit={sendReport} />
      </Modal>

      <MessageInfoModal message={infoFor} onClose={() => setInfoFor(null)} />
      <DeleteMessagesModal forEveryone={Boolean(deleting && canDeleteForEveryone(deleting))} items={deleting} onClose={() => setDeleting(null)} onDelete={deleteMessages} partnerFirstName={firstName} />
      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
      <ImageViewer images={viewerImages} onClose={() => setViewerId(null)} onShowInChat={(messageId) => void jumpTo(messageId)} startId={viewerId} />

      <AiVisibilityDialog
        onChoose={(visibility, remember) => {
          const text = aiChat.pendingQuestion;
          aiChat.setPendingQuestion(null);
          if (remember) setAiVisibility(visibility);
          if (text) void aiChat.run(text, visibility);
        }}
        onClose={() => aiChat.setPendingQuestion(null)}
        open={Boolean(aiChat.pendingQuestion)}
        partner={firstName}
        sharedAllowed={open}
      />

      <Modal description={`For questions you start with @ai in your chats. ${firstName} never sees "Only me" answers.`} onClose={() => setAiSettingsOpen(false)} open={aiSettingsOpen} title="Who sees AI answers?">
        <AiVisibilitySettings
          onChange={(value) => {
            setAiVisibility(value);
            setAiSettingsOpen(false);
            toast.success(value === "ask" ? "You'll choose each time." : value === "private" ? "AI answers will be private to you." : "AI answers will go to both of you.");
          }}
          value={prefs.aiVisibility}
        />
      </Modal>
    </div>
  );
}
