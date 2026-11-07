"use client";

import { generateReactHelpers } from "@uploadthing/react";
import { ArrowDown, ArrowLeft, Ban, CalendarClock, CalendarPlus, CheckCircle2, Flag, Lock, MoreHorizontal, Star, Target, UserRound, Video } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Drawer } from "@/components/app-ui/drawer";
import { Modal } from "@/components/app-ui/modal";
import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { appFetch } from "@/lib/app-api";
import { CHAT_STATE_TEXT, toChatMessage, type ChatMessage, type ChatState, type ConversationDetail, type ConversationSummary, type MessageRow, type ReportReason } from "@/lib/chat";
import { createClient } from "@/lib/client";
import { formatWhen, planProgress } from "@/lib/swap-room";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import type { OurFileRouter } from "@/server/uploadthing";
import { useAppUser } from "../shell/app-user-context";
import { PersonAvatar } from "../swap/person-bits";
import { PersonDrawer } from "../swap/person-drawer";
import { Composer, dayLabel, MessageBubble, ReportForm, TypingRow, type Draft, type LocalMessage } from "./chat-parts";
import { ProgressRing, RoomPanel, ScheduleForm, type PanelTab, type RoomInfo } from "./room-panel";
import { useSwapRoom } from "./use-swap-room";

const { useUploadThing } = generateReactHelpers<OurFileRouter>();

const GROUP_WITHIN_MS = 5 * 60 * 1000;
const AWAY_FROM_LATEST_PX = 200;
const TYPING_SEND_EVERY_MS = 2500;
const TYPING_SHOWN_FOR_MS = 4000;
const READ_DELAY_MS = 150;

// From this width the panel opens beside the chat. Below it, the panel slides over the chat.
const WIDE_QUERY = "(min-width: 1200px)";
const PANEL_DEFAULT_WIDTH = 360;
const PANEL_MIN_WIDTH = 300;
const PANEL_MAX_WIDTH = 640;
const CHAT_MIN_WIDTH = 420;
const RESIZE_KEY_STEP = 24;
const PANEL_WIDTH_KEY = "sv-swap-panel-width";
const PANEL_OPEN_KEY = "sv-swap-panel-open";

function readStored(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The choice still applies until the page reloads.
  }
}

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const useIsWide = () => useSyncExternalStore(subscribeToWidth, () => window.matchMedia(WIDE_QUERY).matches, () => true);

/** Adds or replaces messages by id, keeping them in time order. */
function merge(current: LocalMessage[], incoming: LocalMessage[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) {
    const existing = byId.get(message.id);
    byId.set(message.id, {
      ...existing,
      ...message,
      // A tick never goes backwards, whichever update arrives first.
      deliveredAt: message.deliveredAt ?? existing?.deliveredAt ?? null,
      readAt: message.readAt ?? existing?.readAt ?? null,
      // Keep the local preview until the uploaded photo is ready, so it doesn't flicker.
      mediaUrl: message.deleted ? null : (message.mediaUrl ?? existing?.mediaUrl ?? null),
      pending: false,
      failed: false,
    });
  }
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

const toRow = (message: ChatMessage, senderId: string): MessageRow => ({
  id: message.id,
  conversation_id: message.conversationId,
  sender_id: senderId,
  content: message.content,
  message_type: message.type,
  media_url: message.mediaUrl,
  created_at: message.createdAt,
  delivered_at: message.deliveredAt,
  read_at: message.readAt,
  deleted_at: message.deleted ? message.createdAt : null,
});

function HeaderMenu({ blocked, onProfile, onReport, onBlock, onSchedule, onReview }: { blocked: boolean; onProfile: () => void; onReport: () => void; onBlock: () => void; onSchedule: () => void; onReview: () => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  const items = [
    { label: "Schedule a session", icon: CalendarPlus, action: onSchedule, className: "sm:hidden" },
    { label: "Leave a review", icon: Star, action: onReview, className: "sm:hidden" },
    { label: "View profile", icon: UserRound, action: onProfile },
    { label: "Report", icon: Flag, action: onReport, danger: true },
    { label: blocked ? "Unblock" : "Block", icon: Ban, action: onBlock, danger: !blocked },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <Button aria-expanded={open} aria-haspopup="menu" aria-label="More options" onClick={() => setOpen((value) => !value)} size="icon-sm" title="More options" type="button" variant="ghost">
        <MoreHorizontal size={17} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div animate={{ opacity: 1, y: 0 }} className="absolute top-[calc(100%+6px)] right-0 z-30 grid w-52 gap-0.5 rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)" exit={{ opacity: 0, y: -4 }} initial={{ opacity: 0, y: -4 }} role="menu" transition={{ duration: 0.14 }}>
            {items.map(({ label, icon: Icon, action, danger, className }) => (
              <button
                className={cn("flex h-9 items-center gap-2.5 rounded-md px-2.5 text-left text-[13.5px] font-medium transition-colors duration-150", danger ? "text-(--danger) hover:bg-(--danger-soft)" : "hover:bg-(--surface-2)", className)}
                key={label}
                onClick={() => {
                  setOpen(false);
                  action();
                }}
                role="menuitem"
                type="button"
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ThreadProps {
  summary: ConversationSummary;
  onBack: () => void;
  onRead: (conversationId: string) => void;
  onChanged: () => void;
}

export function ChatThread({ summary, onBack, onRead, onChanged }: ThreadProps) {
  const user = useAppUser();
  const isWide = useIsWide();
  const { id, person } = summary;
  const firstName = person.name.split(" ")[0];
  const open = summary.state === "open";
  const room = useSwapRoom(id, summary.swapRequestId);
  const now = useNow();

  const [messages, setMessages] = useState<LocalMessage[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [away, setAway] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const [profileOpen, setProfileOpen] = useState(false);
  const [report, setReport] = useState<{ message: LocalMessage | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [tab, setTab] = useState<PanelTab>("Plan");
  const [panelOpen, setPanelOpen] = useState(() => (typeof window === "undefined" ? true : readStored(PANEL_OPEN_KEY) !== "0"));
  const [panelWidth, setPanelWidth] = useState(() => {
    const saved = Number(typeof window === "undefined" ? 0 : readStored(PANEL_WIDTH_KEY));
    return saved >= PANEL_MIN_WIDTH && saved <= PANEL_MAX_WIDTH ? saved : PANEL_DEFAULT_WIDTH;
  });
  const [resizing, setResizing] = useState(false);
  const [mediaKey, setMediaKey] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const awayRef = useRef(false);
  const keepOffset = useRef<number | null>(null);
  const dragStart = useRef<{ x: number; width: number } | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const lastTypingSent = useRef(0);
  const typingTimer = useRef<number | undefined>(undefined);
  const readTimer = useRef<number | undefined>(undefined);
  const drafts = useRef(new Map<string, Draft>());
  const { startUpload } = useUploadThing("chatImage");

  /** Records that you've read their messages, and tells their screen straight away. */
  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    window.clearTimeout(readTimer.current);
    readTimer.current = window.setTimeout(() => {
      const at = new Date().toISOString();
      void channelRef.current?.send({ type: "broadcast", event: "read", payload: { userId: user.id, at } });
      void fetch(`/api/chat/${id}/receipts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read: true }) }).catch(() => undefined);
      onRead(id);
    }, READ_DELAY_MS);
  }, [id, onRead, user.id]);

  // First page of messages.
  useEffect(() => {
    let cancelled = false;
    appFetch<ConversationDetail>(`/api/chat/${id}`)
      .then((detail) => {
        if (cancelled) return;
        setMessages((current) => merge(current ?? [], detail.messages));
        setHasMore(detail.hasMore);
        markRead();
      })
      .catch((loadError: Error) => !cancelled && setError(loadError.message));
    return () => {
      cancelled = true;
    };
  }, [id, markRead]);

  // Messages travel two ways: straight from the sender's screen (fast), and from the database (certain).
  // Both carry the same id, so a message never shows twice.
  useEffect(() => {
    const supabase = createClient();
    const filter = `conversation_id=eq.${id}`;

    const receive = (row: MessageRow) => {
      const message = toChatMessage(row, user.id);
      let added = false;
      setMessages((current) => {
        if (!current) return current;
        added = !current.some((item) => item.id === message.id);
        return merge(current, [message]);
      });

      if (!message.mine && !message.readAt) {
        setTyping(false);
        if (awayRef.current) {
          if (added) setUnseen((count) => count + 1);
        } else {
          markRead();
        }
      }
      if (message.type === "image" || message.type === "code" || /https?:\/\//i.test(message.content)) setMediaKey((key) => key + 1);
    };

    const channel = supabase
      .channel(`chat:${id}`, { config: { broadcast: { self: false } } })
      .on("broadcast", { event: "message" }, ({ payload }) => receive(payload as MessageRow))
      .on("broadcast", { event: "read" }, ({ payload }) => {
        const { userId, at } = payload as { userId: string; at: string };
        if (userId === user.id) return;
        // They've just read everything you had sent.
        setMessages((current) => current?.map((item) => (item.mine && !item.readAt && !item.pending && !item.failed ? { ...item, deliveredAt: item.deliveredAt ?? at, readAt: at } : item)) ?? current);
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if ((payload as { userId?: string }).userId === user.id) return;
        setTyping(true);
        window.clearTimeout(typingTimer.current);
        typingTimer.current = window.setTimeout(() => setTyping(false), TYPING_SHOWN_FOR_MS);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_conversations", filter: `id=eq.${id}` }, (payload) => {
        if ((payload.new as { locked_at: string | null }).locked_at !== (payload.old as { locked_at?: string | null }).locked_at) onChanged();
      })
      .subscribe();

    channelRef.current = channel;
    const onVisible = () => !awayRef.current && markRead();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearTimeout(typingTimer.current);
      window.clearTimeout(readTimer.current);
      document.removeEventListener("visibilitychange", onVisible);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [id, user.id, markRead, onChanged]);

  // Opens at the newest message. New ones only pull you down when you're already at the bottom,
  // or when you sent them. Otherwise a button shows how many arrived.
  const count = messages?.length ?? 0;
  const lastMine = messages?.at(-1)?.mine;
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    if (keepOffset.current !== null) {
      scroller.scrollTop = scroller.scrollHeight - keepOffset.current;
      keepOffset.current = null;
      return;
    }

    if (!awayRef.current || lastMine) {
      scroller.scrollTo({ top: scroller.scrollHeight, behavior: scroller.scrollTop > 0 ? "smooth" : "auto" });
    }
    // Runs when the number of messages changes, not when scrolling does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, typing]);

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const isAway = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > AWAY_FROM_LATEST_PX;
    if (isAway === awayRef.current) return;

    awayRef.current = isAway;
    setAway(isAway);
    if (!isAway) {
      setUnseen(0);
      markRead();
    }
  }

  function jumpToLatest() {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }

  async function loadOlder() {
    const oldest = messages?.find((message) => !message.pending);
    if (!oldest || loadingOlder) return;

    setLoadingOlder(true);
    try {
      const detail = await appFetch<ConversationDetail>(`/api/chat/${id}?before=${encodeURIComponent(oldest.createdAt)}`);
      const scroller = scrollerRef.current;
      if (scroller) keepOffset.current = scroller.scrollHeight - scroller.scrollTop;
      setMessages((current) => merge(current ?? [], detail.messages));
      setHasMore(detail.hasMore);
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : "Unable to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  }

  function sendTyping() {
    const now = Date.now();
    if (now - lastTypingSent.current < TYPING_SEND_EVERY_MS) return;
    lastTypingSent.current = now;
    void channelRef.current?.send({ type: "broadcast", event: "typing", payload: { userId: user.id } });
  }

  async function deliver(messageId: string, draft: Draft) {
    try {
      let mediaUrl: string | undefined;
      if (draft.file) {
        const uploaded = await startUpload([draft.file]);
        mediaUrl = uploaded?.[0]?.ufsUrl;
        if (!mediaUrl) throw new Error("The photo couldn't be uploaded.");
      }

      const saved = await appFetch<ChatMessage>(`/api/chat/${id}/messages`, { method: "POST", body: { id: messageId, type: draft.type, content: draft.content, mediaUrl } });
      drafts.current.delete(messageId);
      setMessages((current) => merge(current ?? [], [saved]));
      // Their screen gets it now, without waiting for the database to pass it on.
      void channelRef.current?.send({ type: "broadcast", event: "message", payload: toRow(saved, user.id) });
      if (draft.type !== "text" || /https?:\/\//i.test(draft.content)) setMediaKey((key) => key + 1);
    } catch (sendError) {
      setMessages((current) => (current ?? []).map((message) => (message.id === messageId ? { ...message, pending: false, failed: true } : message)));
      toast.error(sendError instanceof Error ? sendError.message : "Your message couldn't be sent.");
      onChanged();
    }
  }

  function send(draft: Draft) {
    // The message gets its final id here, so the server copy replaces this one in place.
    const messageId = crypto.randomUUID();
    drafts.current.set(messageId, draft);
    lastTypingSent.current = 0;

    setMessages((current) => [
      ...(current ?? []),
      {
        id: messageId,
        conversationId: id,
        mine: true,
        type: draft.type,
        content: draft.content,
        mediaUrl: draft.file ? URL.createObjectURL(draft.file) : null,
        createdAt: new Date().toISOString(),
        deliveredAt: null,
        readAt: null,
        deleted: false,
        pending: true,
      },
    ]);
    void deliver(messageId, draft);
  }

  function retry(message: LocalMessage) {
    const draft = drafts.current.get(message.id);
    if (!draft) return;
    setMessages((current) => (current ?? []).map((item) => (item.id === message.id ? { ...item, failed: false, pending: true } : item)));
    void deliver(message.id, draft);
  }

  function askDelete(message: LocalMessage) {
    setConfirm({
      title: "Delete this message?",
      description: `It's removed for you and ${firstName}. You can't undo this.`,
      confirmLabel: "Delete",
      danger: true,
      onConfirm: async () => {
        await appFetch(`/api/chat/messages/${message.id}`, { method: "DELETE" });
        setMessages((current) => (current ?? []).map((item) => (item.id === message.id ? { ...item, deleted: true, content: "", mediaUrl: null } : item)));
      },
    });
  }

  async function sendReport(reason: ReportReason, details: string) {
    try {
      await appFetch("/api/reports", { method: "POST", body: { userId: person.id, reason, description: details, conversationId: id, messageId: report?.message?.id } });
      setReport(null);
      toast.success("Your report was sent. An admin will review it.");
    } catch (reportError) {
      toast.error(reportError instanceof Error ? reportError.message : "Your report couldn't be sent.");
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

  function togglePanel(next = !panelOpen) {
    setPanelOpen(next);
    if (isWide) store(PANEL_OPEN_KEY, next ? "1" : "0");
  }

  function openTab(next: PanelTab) {
    setTab(next);
    togglePanel(true);
  }

  // Panel resizing, by pointer or keyboard.
  const clampWidth = (width: number) => Math.round(Math.max(PANEL_MIN_WIDTH, Math.min(width, PANEL_MAX_WIDTH, (rootRef.current?.clientWidth ?? Infinity) - CHAT_MIN_WIDTH)));

  function startResize(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, width: panelWidth };
    setResizing(true);
  }

  function endResize() {
    if (!dragStart.current) return;
    dragStart.current = null;
    setResizing(false);
    store(PANEL_WIDTH_KEY, String(panelWidth));
  }

  function handleResizeKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = clampWidth(panelWidth + (event.key === "ArrowLeft" ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP));
    setPanelWidth(next);
    store(PANEL_WIDTH_KEY, String(next));
  }

  const info: RoomInfo = { conversationId: id, partnerName: person.name, youTeach: summary.youTeach, youLearn: summary.youLearn, open };
  const goals = room.room?.goals ?? [];
  const { percent } = planProgress(goals);
  const nextMeeting = room.room?.meetings.filter((meeting) => meeting.status === "confirmed" && new Date(meeting.startsAt).getTime() > now - meeting.minutes * 60_000).sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const needsReply = room.room?.meetings.filter((meeting) => meeting.status === "proposed" && !meeting.proposedByMe) ?? [];
  const focus = (["me", "them"] as const).map((teacher) => ({ teacher, goal: goals.find((goal) => goal.teacher === teacher && !goal.done) ?? null }));
  const hasSwap = Boolean(summary.swapRequestId);
  const showPanel = hasSwap && panelOpen;
  const avatar = <PersonAvatar person={person} size="sm" />;
  const closedText = open ? null : summary.state === "locked" && summary.lockReason ? `${CHAT_STATE_TEXT.locked} Reason: ${summary.lockReason}` : CHAT_STATE_TEXT[summary.state as Exclude<ChatState, "open">];
  const panel = (panelId: string) => <RoomPanel api={room} id={panelId} info={info} mediaKey={mediaKey} onSchedule={() => setScheduling(true)} onTab={setTab} tab={tab} />;

  return (
    <div className={cn("flex h-full min-w-0", resizing && "cursor-col-resize select-none")} ref={rootRef}>
      <section aria-label={`Chat with ${person.name}`} className="relative flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface) px-3 sm:px-4">
          <Button aria-label="Back to conversations" className="md:hidden" onClick={onBack} size="icon-sm" type="button" variant="ghost">
            <ArrowLeft size={18} />
          </Button>
          <button className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-(--primary-solid)" onClick={() => setProfileOpen(true)} type="button">
            {avatar}
            <span className="grid min-w-0">
              <strong className="truncate text-sm font-bold">{person.name}</strong>
              <small className="truncate text-[12.5px] text-(--text-muted)">
                {typing ? <span className="font-medium text-(--primary-text)">typing…</span> : summary.youTeach && summary.youLearn ? `${person.online ? "Online · " : ""}${summary.youTeach} ⇄ ${summary.youLearn}` : person.online ? "Online" : "Swap partner"}
              </small>
            </span>
          </button>

          <div className="flex shrink-0 items-center gap-1">
            {hasSwap && (
              <>
                <Button className="hidden sm:inline-flex" disabled size="sm" title="Video calls are coming soon" type="button" variant="outline">
                  <Video size={15} /> <span className="hidden md:inline">Call</span> <span className="rounded bg-(--surface-3) px-1 text-[10px] font-bold">Soon</span>
                </Button>
                <Button aria-label="Schedule a session" className="hidden sm:inline-flex" disabled={!open} onClick={() => setScheduling(true)} size="icon-sm" title="Schedule a session" type="button" variant="ghost">
                  <CalendarPlus size={17} />
                </Button>
                <Button aria-label="Leave a review" className="hidden sm:inline-flex" onClick={() => openTab("Review")} size="icon-sm" title="Reviews" type="button" variant="ghost">
                  <Star size={17} />
                </Button>
                <Button
                  aria-expanded={showPanel}
                  aria-label={`${showPanel ? "Hide" : "Show"} swap plan, ${percent}% done`}
                  className={cn("gap-1.5 px-2", showPanel && "border-(--primary-solid) bg-(--primary-soft)")}
                  onClick={() => togglePanel()}
                  size="sm"
                  title={showPanel ? "Hide swap plan" : "Show swap plan"}
                  type="button"
                  variant="outline"
                >
                  <ProgressRing label="" percent={percent} size={20} />
                  <span className="hidden sm:inline">Plan</span>
                  <span className="text-xs font-semibold text-(--text-muted) tabular-nums">{percent}%</span>
                  {needsReply.length > 0 && <span aria-label="A session needs your reply" className="size-2 rounded-full bg-(--warning)" />}
                </Button>
              </>
            )}
            <HeaderMenu blocked={summary.state === "blocked_by_you"} onBlock={toggleBlock} onProfile={() => setProfileOpen(true)} onReport={() => setReport({ message: null })} onReview={() => openTab("Review")} onSchedule={() => setScheduling(true)} />
          </div>
        </header>

        {hasSwap && focus.some((item) => item.goal) && (
          <div className="grid shrink-0 grid-cols-1 gap-px border-b border-(--line) bg-(--line) sm:grid-cols-2">
            {focus.map(({ teacher, goal }, index) => (
              <div className={cn("min-w-0 items-center gap-2.5 bg-(--surface) px-4 py-2", index === 0 ? "flex" : "hidden sm:flex")} key={teacher}>
                <Target className="shrink-0 text-(--primary-text)" size={15} />
                <span className="grid min-w-0 flex-1">
                  <small className="text-[11px] font-semibold text-(--text-subtle)">{teacher === "me" ? `You're teaching ${firstName}` : `${firstName} is teaching you`}</small>
                  <span className="truncate text-[13px] font-semibold">{goal ? goal.title : "All goals done"}</span>
                </span>
                {goal && open && (
                  <Button onClick={() => void room.toggleGoal(goal.id, true)} size="xs" title="Mark this goal as done" type="button" variant="outline">
                    <CheckCircle2 size={13} /> Done
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}

        {(needsReply.length > 0 || nextMeeting) && (
          <button className="flex shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface-2) px-4 py-2 text-left text-[13px] transition-colors duration-150 hover:bg-(--surface-3)" onClick={() => openTab("Sessions")} type="button">
            <CalendarClock className={cn("shrink-0", needsReply.length ? "text-(--warning)" : "text-(--primary-text)")} size={15} />
            <span className="min-w-0 flex-1 truncate">
              {needsReply.length > 0 ? (
                <><strong className="font-semibold">{firstName} proposed a session:</strong> {needsReply[0].topic}, {formatWhen(needsReply[0].startsAt)}</>
              ) : nextMeeting ? (
                <><strong className="font-semibold">Next session:</strong> {nextMeeting.topic}, {formatWhen(nextMeeting.startsAt)}</>
              ) : null}
            </span>
            <span className="shrink-0 text-xs font-semibold text-(--primary-text)">{needsReply.length ? "Reply" : "View"}</span>
          </button>
        )}

        <div className="relative min-h-0 flex-1">
          <div aria-label="Messages" className="h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-4 sm:px-4" onScroll={handleScroll} ref={scrollerRef} role="log">
            {error && <ErrorNote message={error} />}
            {!messages && !error && <RowsSkeleton label="Loading messages" rows={4} />}

            {messages && (
              <>
                {hasMore && (
                  <div className="mb-3 flex justify-center">
                    <Button disabled={loadingOlder} onClick={() => void loadOlder()} size="sm" type="button" variant="outline">{loadingOlder ? "Loading" : "Load earlier messages"}</Button>
                  </div>
                )}

                {messages.length === 0 && (
                  <div className="mx-auto mt-6 grid max-w-sm animate-in justify-items-center rounded-xl border border-(--line) bg-(--surface) p-5 text-center duration-300 fade-in">
                    <PersonAvatar person={person} size="lg" />
                    <h2 className="mt-3 font-heading text-lg font-extrabold">Say hello to {firstName}</h2>
                    <p className="mt-1 text-sm text-(--text-muted)">Agree on goals in the plan, then schedule your first session. Share links, code or photos of your notes here.</p>
                  </div>
                )}

                <ul className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
                  <AnimatePresence initial={false}>
                    {messages.map((message, index) => {
                      const previous = messages[index - 1];
                      const showDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
                      const grouped = !showDay && previous.mine === message.mine && previous.type !== "system" && message.type !== "system" && new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < GROUP_WITHIN_MS;

                      return (
                        <motion.li animate={{ opacity: 1, y: 0 }} className={cn(!grouped && "mt-2")} initial={{ opacity: 0, y: 6 }} key={message.id} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
                          {showDay && (
                            <div className="my-3 flex items-center gap-3 text-[11.5px] font-medium text-(--text-subtle)">
                              <span className="h-px flex-1 bg-(--line)" />
                              {dayLabel(message.createdAt)}
                              <span className="h-px flex-1 bg-(--line)" />
                            </div>
                          )}
                          <MessageBubble avatar={avatar} grouped={grouped} message={message} name={person.name} onDelete={askDelete} onReport={(item) => setReport({ message: item })} onRetry={retry} />
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                  {typing && <li><TypingRow avatar={avatar} name={firstName} /></li>}
                </ul>
              </>
            )}
          </div>

          <AnimatePresence>
            {away && (
              <motion.button
                animate={{ opacity: 1, y: 0 }}
                className={cn("absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-(--shadow-md) transition-colors duration-150", unseen ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line) bg-(--surface) hover:bg-(--surface-2)")}
                exit={{ opacity: 0, y: 6 }}
                initial={{ opacity: 0, y: 6 }}
                onClick={jumpToLatest}
                transition={{ duration: 0.16 }}
                type="button"
              >
                <ArrowDown size={13} /> {unseen ? `${unseen} new ${unseen === 1 ? "message" : "messages"}` : "Latest messages"}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {closedText ? (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-(--line) bg-(--surface) px-4 py-3">
            <span className="flex items-center gap-2 text-sm text-(--text-muted)">
              {summary.state.startsWith("blocked") ? <Ban className="shrink-0" size={15} /> : <Lock className="shrink-0" size={15} />} {closedText}
            </span>
            {summary.state === "blocked_by_you" && <Button onClick={toggleBlock} size="sm" type="button" variant="outline">Unblock</Button>}
            {summary.state === "ended" && <Button asChild size="sm" variant="outline"><Link href="/matches">Find a new swap</Link></Button>}
          </div>
        ) : (
          <Composer name={firstName} onSchedule={hasSwap ? () => setScheduling(true) : undefined} onSend={send} onTyping={sendTyping} />
        )}
      </section>

      {isWide && showPanel && (
        <div
          aria-label="Resize the swap plan. Use the left and right arrow keys."
          aria-orientation="vertical"
          aria-valuemax={PANEL_MAX_WIDTH}
          aria-valuemin={PANEL_MIN_WIDTH}
          aria-valuenow={panelWidth}
          className="group relative z-10 -mx-1 w-2 shrink-0 cursor-col-resize touch-none focus-visible:outline-none"
          onDoubleClick={() => { const next = clampWidth(PANEL_DEFAULT_WIDTH); setPanelWidth(next); store(PANEL_WIDTH_KEY, String(next)); }}
          onKeyDown={handleResizeKey}
          onPointerCancel={endResize}
          onPointerDown={startResize}
          onPointerMove={(event) => dragStart.current && setPanelWidth(clampWidth(dragStart.current.width + dragStart.current.x - event.clientX))}
          onPointerUp={endResize}
          role="separator"
          tabIndex={0}
          title="Drag to resize. Double-click to reset."
        >
          <span className={cn("absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-(--line) transition-[background-color,width] duration-150 group-hover:w-0.5 group-hover:bg-(--primary-solid) group-focus-visible:w-0.5 group-focus-visible:bg-(--primary-solid)", resizing && "w-0.5 bg-(--primary-solid)")} />
          <span className={cn("absolute top-1/2 left-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--line-strong) transition-colors duration-150 group-hover:bg-(--primary-solid)", resizing && "bg-(--primary-solid)")} />
        </div>
      )}

      {isWide && hasSwap && (
        <aside
          aria-hidden={!showPanel}
          aria-label="Swap plan"
          className={cn("h-full shrink-0 overflow-hidden bg-(--bg) ease-smooth motion-reduce:transition-none", !resizing && "transition-[width] duration-300")}
          inert={!showPanel}
          style={{ width: showPanel ? panelWidth : 0, maxWidth: `calc(100% - ${CHAT_MIN_WIDTH}px)` }}
        >
          <div className="h-full min-w-[300px]" style={{ width: panelWidth }}>{panel("room-panel")}</div>
        </aside>
      )}

      <Drawer label="Swap plan" onClose={() => togglePanel(false)} open={showPanel && !isWide}>
        {panel("room-drawer")}
      </Drawer>

      <PersonDrawer onClose={() => setProfileOpen(false)} onRequest={() => setProfileOpen(false)} personId={profileOpen ? person.id : null} />

      <Modal description={`${firstName} gets it in the chat and can accept or decline.`} onClose={() => setScheduling(false)} open={scheduling} title="Schedule a session">
        {scheduling && <ScheduleForm goals={goals} info={info} onClose={() => setScheduling(false)} onSubmit={async (meeting) => { const done = await room.proposeMeeting(meeting); if (done) setTab("Sessions"); return done; }} />}
      </Modal>

      <Modal description="Reports go to the Skill-Verse admin team." onClose={() => setReport(null)} open={Boolean(report)} title={report?.message ? "Report this message" : `Report ${person.name}`}>
        <ReportForm aboutMessage={Boolean(report?.message)} name={firstName} onClose={() => setReport(null)} onSubmit={sendReport} />
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </div>
  );
}
