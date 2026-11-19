"use client";

import { ArrowDown, ArrowLeft, Ban, Bell, BellOff, Loader2, CalendarClock, CalendarPlus, CheckCircle2, ChevronDown, ChevronUp, Copy, Flag, Lock, MoreHorizontal, Palette, Pin, Search, Sparkles, Star, StarOff, Target, Trash2, UserRound, Video, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Drawer } from "@/components/app-ui/drawer";
import { BottomSheet } from "@/components/app-ui/sheet";
import { Modal } from "@/components/app-ui/modal";
import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { appFetch } from "@/lib/app-api";
import { CHAT_STATE_TEXT, DELETE_FOR_EVERYONE_MS, EDIT_WINDOW_MS, MAX_PINNED, MAX_SELECTED, messagePreview, toChatMessage, type ChatMessage, type ChatState, type ConversationDetail, type ConversationSummary, type MessageReaction, type MessageRow, type ReportReason } from "@/shared/chat/chat";
import { createClient } from "@/lib/supabase/client";
import { formatWhen, planProgress } from "@/modules/peer-to-peer/lib/swap-room";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { uploadToStorage } from "@/shared/uploads/storage-upload";
import { useAppUser } from "@/shared/auth/app-user-context";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";
import { CHAT_WALLPAPERS, setAiVisibility, setChatWallpaper, toggleMutedChat, useChatPrefs } from "@/shared/chat/chat-prefs";
import { isAiPrompt, stripAiTag, type AiVisibility } from "@/shared/ai/ai";
import { Composer, copyText, dayLabel, formatTime, MessageBubble, ReportForm, TypingRow, type Draft, type LocalMessage, type MessageAction, type QuoteInfo } from "@/shared/chat/chat-parts";
import { ImageViewer, type ViewerImage } from "@/shared/chat/image-viewer";
import { AiAnswerBubble, AiPrivateQuestion, AiThinkingRow, AiVisibilityDialog, AiVisibilitySettings } from "./ai-parts";
import { AiPanel } from "./ai-panel";
import { useChatAi } from "./use-chat-ai";
import { ProgressRing, RoomPanel, ScheduleForm, type PanelTab, type RoomInfo } from "./room-panel";
import { useSwapRoom } from "./use-swap-room";


const GROUP_WITHIN_MS = 5 * 60 * 1000;
const AWAY_FROM_LATEST_PX = 200;
const TYPING_SEND_EVERY_MS = 2500;
const TYPING_SHOWN_FOR_MS = 4000;
const READ_DELAY_MS = 150;
const HIGHLIGHT_MS = 1600;
const JUMP_MAX_PAGES = 20;
// Photos are resized in the browser before upload, so they send in a fraction of the time.
const PHOTO_MAX_SIDE = 1600;
const PHOTO_QUALITY = 0.85;

/** Conversations opened in this tab. Coming back to one shows it at once, then it refreshes. */
const threadCache = new Map<string, { messages: LocalMessage[]; hasMore: boolean; pinned: LocalMessage[] }>();
const prefetching = new Set<string>();

/**
 * Starts loading a chat before it's opened, for example when the pointer moves over it
 * in the list. Opening it then shows the messages at once.
 */
export function prefetchThread(id: string) {
  if (threadCache.has(id) || prefetching.has(id)) return;
  prefetching.add(id);
  appFetch<ConversationDetail>(`/api/chat/${id}`)
    .then((detail) => {
      if (!threadCache.has(id)) threadCache.set(id, { messages: detail.messages, hasMore: detail.hasMore, pinned: detail.pinned ?? [] });
    })
    .catch(() => undefined)
    .finally(() => prefetching.delete(id));
}

/** How close to the top, in pixels, before older messages start loading. */
const LOAD_OLDER_AT_PX = 160;

/** Shrinks big photos to a sensible size. GIFs and small images are sent as they are. */
async function shrinkPhoto(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size < 400 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", PHOTO_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file;
  }
}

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
      progress: undefined,
      reactions: message.reactions ?? existing?.reactions ?? [],
      starred: message.starred ?? existing?.starred ?? false,
    });
  }
  // Times can arrive in slightly different formats, so compare them as dates.
  return [...byId.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/**
 * Applies one person's reaction change to a message's list.
 * A chat has two people, so the other person's share of a count is everything that isn't yours.
 */
function applyReaction(list: MessageReaction[], emoji: string | null, byMe: boolean): MessageReaction[] {
  const next = list
    .map((item) => (byMe ? (item.mine ? { ...item, count: item.count - 1, mine: false } : item) : item.count - (item.mine ? 1 : 0) > 0 ? { ...item, count: item.count - 1 } : item))
    .filter((item) => item.count > 0);
  if (!emoji) return next;
  const found = next.find((item) => item.emoji === emoji);
  return found ? next.map((item) => (item === found ? { ...item, count: item.count + 1, mine: item.mine || byMe } : item)) : [...next, { emoji, count: 1, mine: byMe }];
}

/** Keeps the pinned list in step with a message: newest pin first, three at most. */
function withPin(list: LocalMessage[], message: LocalMessage) {
  const rest = list.filter((item) => item.id !== message.id);
  if (!message.pinnedAt || message.deleted) return rest;
  return [message, ...rest].sort((a, b) => (b.pinnedAt ?? "").localeCompare(a.pinnedAt ?? "")).slice(0, MAX_PINNED);
}

const longWhen = (value: string | null) => (value ? new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "Not yet");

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
  reply_to_id: message.replyToId,
  edited_at: message.editedAt,
  pinned_at: message.pinnedAt,
  is_ai: Boolean(message.ai),
  ai_prompt: message.ai?.prompt ?? null,
});

function HeaderMenu({ blocked, muted, onProfile, onReport, onBlock, onSchedule, onReview, onSearch, onSaved, onMute, onWallpaper, onAiSettings }: { blocked: boolean; muted: boolean; onProfile: () => void; onReport: () => void; onBlock: () => void; onSchedule: () => void; onReview: () => void; onSearch: () => void; onSaved: () => void; onMute: () => void; onWallpaper: () => void; onAiSettings: () => void }) {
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
    { label: "Search in chat", icon: Search, action: onSearch, className: "sm:hidden" },
    { label: "Pinned and starred", icon: Star, action: onSaved },
    { label: muted ? "Unmute notifications" : "Mute notifications", icon: muted ? Bell : BellOff, action: onMute },
    { label: "Chat wallpaper", icon: Palette, action: onWallpaper },
    { label: "AI answers: who sees them", icon: Sparkles, action: onAiSettings },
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

/** A chat message, or one of your private @ai questions and answers shown between them. */
type TimelineItem = LocalMessage & { aiPrivate?: { exchangeId: string; role: "question" | "answer"; pending?: boolean; sharedMessageId: string | null } };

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

  const [messages, setMessages] = useState<LocalMessage[] | null>(() => threadCache.get(id)?.messages ?? null);
  const [hasMore, setHasMore] = useState(() => threadCache.get(id)?.hasMore ?? false);
  const [pinned, setPinned] = useState<LocalMessage[]>(() => threadCache.get(id)?.pinned ?? []);
  const [pinIndex, setPinIndex] = useState(0);
  const [infoFor, setInfoFor] = useState<LocalMessage | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);
  const [savedKey, setSavedKey] = useState(0);
  const prefs = useChatPrefs();
  const muted = prefs.muted.includes(id);
  const [replyTo, setReplyTo] = useState<LocalMessage | null>(null);
  const [editing, setEditing] = useState<LocalMessage | null>(null);
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<LocalMessage[] | null>(null);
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
  const [sheetOpen, setSheetOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const wallpaperClass = (CHAT_WALLPAPERS.find((item) => item.id === prefs.wallpaper) ?? CHAT_WALLPAPERS[0]).className;
  const [panelWidth, setPanelWidth] = useState(() => {
    const saved = Number(typeof window === "undefined" ? 0 : readStored(PANEL_WIDTH_KEY));
    return saved >= PANEL_MIN_WIDTH && saved <= PANEL_MAX_WIDTH ? saved : PANEL_DEFAULT_WIDTH;
  });
  const [resizing, setResizing] = useState(false);
  const [mediaKey, setMediaKey] = useState(0);
  const ai = useChatAi(id);
  const [panelView, setPanelView] = useState<"room" | "ai">("room");
  // An @ai question waiting for you to choose who sees the answer.
  const [aiAsk, setAiAsk] = useState<string | null>(null);
  const [aiSettingsOpen, setAiSettingsOpen] = useState(false);
  const [aiAnswering, setAiAnswering] = useState(false);
  const [partnerAiThinking, setPartnerAiThinking] = useState(false);
  const partnerAiTimer = useRef<number | undefined>(undefined);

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
  const hiddenIds = useRef(new Set<string>());
  const highlightTimer = useRef<number | undefined>(undefined);

  // Keep this chat in memory, so opening it again is instant.
  useEffect(() => {
    if (messages) threadCache.set(id, { messages: messages.filter((item) => !item.pending && !item.failed), hasMore, pinned });
  }, [id, messages, hasMore, pinned]);

  /**
   * If another tab signed in to a different account, this tab would send as that account.
   * Reload instead, so messages always come from the person on screen.
   */
  const sameAccount = useCallback(async () => {
    const { data } = await createClient().auth.getSession();
    if (data.session?.user.id === user.id) return true;
    toast.error("You signed in to another account in a different tab. Reloading.");
    window.setTimeout(() => window.location.reload(), 900);
    return false;
  }, [user.id]);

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
        // Messages the server no longer returns (deleted for you elsewhere) drop out of the cached copy.
        const fresh = new Set(detail.messages.map((item) => item.id));
        const oldest = detail.messages[0]?.createdAt ?? "";
        setMessages((current) => merge((current ?? []).filter((item) => item.pending || item.failed || fresh.has(item.id) || item.createdAt < oldest), detail.messages));
        setHasMore(detail.hasMore);
        setPinned(detail.pinned ?? []);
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
      if (hiddenIds.current.has(row.id)) return;
      const message = toChatMessage(row, user.id);
      let added = false;
      setPinned((current) => (message.pinnedAt || current.some((item) => item.id === message.id) ? withPin(current, message) : current));
      setMessages((current) => {
        if (!current) return current;
        added = !current.some((item) => item.id === message.id);
        return merge(current, [message]);
      });

      if (message.ai) setPartnerAiThinking(false);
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
      .on("broadcast", { event: "reaction" }, ({ payload }) => {
        const { userId, messageId, emoji } = payload as { userId: string; messageId: string; emoji: string | null };
        if (userId === user.id) return;
        setMessages((current) => current?.map((item) => (item.id === messageId ? { ...item, reactions: applyReaction(item.reactions ?? [], emoji, false) } : item)) ?? current);
      })
      .on("broadcast", { event: "ai" }, ({ payload }) => {
        const { userId, thinking } = payload as { userId: string; thinking: boolean };
        if (userId === user.id) return;
        setPartnerAiThinking(thinking);
        window.clearTimeout(partnerAiTimer.current);
        if (thinking) partnerAiTimer.current = window.setTimeout(() => setPartnerAiThinking(false), 45_000);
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

    // Like most chat apps, older messages load by themselves as you near the top.
    if (scroller.scrollTop < LOAD_OLDER_AT_PX && hasMore && !loadingOlder) void loadOlder();

    const isAway = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > AWAY_FROM_LATEST_PX;
    if (isAway === awayRef.current) return;

    awayRef.current = isAway;
    setAway(isAway);
    if (!isAway) {
      setUnseen(0);
      markRead();
    }
  }

  // A short first page can leave no room to scroll, so nothing would trigger the next one.
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !hasMore || loadingOlder || !messages?.length) return;
    if (scroller.scrollHeight <= scroller.clientHeight + LOAD_OLDER_AT_PX) void loadOlder();
    // Checks after each page arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, hasMore]);

  function jumpToLatest() {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }

  async function loadOlder() {
    const oldest = messages?.find((message) => !message.pending);
    if (!oldest || loadingOlder) return;

    setLoadingOlder(true);
    try {
      const detail = await appFetch<Pick<ConversationDetail, "messages" | "hasMore">>(`/api/chat/${id}?before=${encodeURIComponent(oldest.createdAt)}`);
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

  /**
   * Saves a message in one trip, straight from the browser to the database.
   * Before the database update is run it falls back to the API.
   */
  async function save(messageId: string, draft: Draft, mediaUrl?: string): Promise<ChatMessage> {
    const { data, error: rpcError } = await createClient().rpc("send_chat_message", {
      p_id: messageId,
      p_conversation_id: id,
      p_type: draft.type,
      p_content: draft.content,
      p_media_url: mediaUrl ?? null,
      p_reply_to_id: draft.replyToId ?? null,
    });
    if (!rpcError && data) return toChatMessage(data as MessageRow, user.id);
    if (rpcError && rpcError.code !== "PGRST202" && rpcError.code !== "42883") throw new Error(rpcError.message || "Your message couldn't be sent.");
    return appFetch<ChatMessage>(`/api/chat/${id}/messages`, { method: "POST", body: { id: messageId, type: draft.type, content: draft.content, mediaUrl, replyToId: draft.replyToId } });
  }

  async function deliver(messageId: string, draft: Draft) {
    try {
      if (!(await sameAccount())) throw new Error("Signed in to another account.");

      let mediaUrl: string | undefined;
      if (draft.file) {
        // Photos go to this chat's folder in storage, through a one-time link from our API.
        // A dropped upload is retried before the message is marked as not sent.
        const photo = await shrinkPhoto(draft.file);
        mediaUrl = await uploadToStorage(
          () => appFetch<{ uploadUrl: string; publicUrl: string }>(`/api/chat/${id}/upload`, { method: "POST", body: { contentType: photo.type, size: photo.size } }),
          photo,
          (progress) => setMessages((current) => current?.map((item) => (item.id === messageId ? { ...item, progress } : item)) ?? current),
        );
      }

      const saved = await save(messageId, draft, mediaUrl);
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

  const aiReady = Boolean(ai.data?.limits.configured && ai.data.limits.assistantEnabled);

  /** Sends an @ai question, after asking who should see it when that isn't set yet. */
  function sendToAi(text: string) {
    if (stripAiTag(text).length < 2) {
      toast.error("Write your question after @ai.");
      return;
    }
    const pref = prefs.aiVisibility;
    if (pref === "ask") setAiAsk(text);
    else void runAi(text, pref === "shared" && !open ? "private" : pref);
  }

  async function runAi(text: string, visibility: AiVisibility) {
    if (!(await sameAccount())) return;
    setAiAnswering(true);
    try {
      if (visibility === "private") {
        await ai.ask({ question: text, visibility, mode: "inline" });
        return;
      }

      // Your question shows at once, like any message. The answer follows it.
      const questionId = crypto.randomUUID();
      setMessages((current) => [
        ...(current ?? []),
        { id: questionId, conversationId: id, mine: true, type: "text", content: text, mediaUrl: null, createdAt: new Date().toISOString(), deliveredAt: null, readAt: null, deleted: false, replyToId: null, editedAt: null, pinnedAt: null, reactions: [], starred: false, pending: true },
      ]);
      void channelRef.current?.send({ type: "broadcast", event: "ai", payload: { userId: user.id, thinking: true } });
      const result = await ai.ask({ question: text, visibility, mode: "inline", questionId });
      void channelRef.current?.send({ type: "broadcast", event: "ai", payload: { userId: user.id, thinking: false } });

      if (!result) {
        // Not sent. If the server did post the question, the live connection brings it back.
        setMessages((current) => current?.filter((item) => !(item.id === questionId && item.pending)) ?? current);
        return;
      }
      const incoming = [result.question, result.message].filter(Boolean) as ChatMessage[];
      setMessages((current) => merge(current ?? [], incoming));
      for (const message of incoming) void channelRef.current?.send({ type: "broadcast", event: "message", payload: toRow(message, user.id) });
    } finally {
      setAiAnswering(false);
    }
  }

  /** Posts AI answers into the chat for both people, from the AI panel or a private answer. */
  function postShared(message: ChatMessage) {
    setMessages((current) => (current ? merge(current, [message]) : current));
    void channelRef.current?.send({ type: "broadcast", event: "message", payload: toRow(message, user.id) });
    toast.success(`Shared in the chat with ${firstName}.`);
  }

  async function shareInline(exchangeId: string) {
    const exchange = ai.inline.find((item) => item.id === exchangeId);
    if (!exchange) return;
    const message = await ai.share(exchange);
    if (message) postShared(message);
  }

  function send(draft: Draft) {
    if (draft.type === "text" && aiReady && isAiPrompt(draft.content)) {
      setReplyTo(null);
      sendToAi(draft.content);
      return;
    }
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
        replyToId: draft.replyToId ?? null,
        editedAt: null,
        pinnedAt: null,
        reactions: [],
        starred: false,
        pending: true,
        progress: draft.file ? 0 : undefined,
      },
    ]);
    setReplyTo(null);
    void deliver(messageId, draft);
  }

  function retry(message: LocalMessage) {
    const draft = drafts.current.get(message.id);
    if (!draft) return;
    setMessages((current) => (current ?? []).map((item) => (item.id === message.id ? { ...item, failed: false, pending: true } : item)));
    void deliver(message.id, draft);
  }

  const canEditMessage = (message: LocalMessage) => open && message.mine && message.type === "text" && !message.deleted && now - new Date(message.createdAt).getTime() < EDIT_WINDOW_MS;
  const canDeleteForEveryone = (items: LocalMessage[]) => items.length > 0 && items.every((item) => item.mine && !item.deleted && now - new Date(item.createdAt).getTime() < DELETE_FOR_EVERYONE_MS);

  function quoteFor(message: LocalMessage): QuoteInfo {
    return { id: message.id, name: message.mine ? "You" : firstName, preview: messagePreview(message) || "Photo" };
  }

  function handleAction(action: MessageAction, message: LocalMessage) {
    if (action === "reply") {
      setEditing(null);
      setReplyTo(message);
    }
    if (action === "copy") void copyText(message.content, "Message copied.");
    if (action === "edit") {
      setReplyTo(null);
      setEditing(message);
    }
    if (action === "select") setSelected(new Set([message.id]));
    if (action === "delete") setDeleting([message]);
    if (action === "report") setReport({ message });
    if (action === "pin") void setPin(message, !message.pinnedAt);
    if (action === "star") void setStars([message], !message.starred);
    if (action === "info") setInfoFor(message);
  }

  /** Your reaction shows at once, then the server and their screen catch up. */
  async function react(message: LocalMessage, emoji: string | null) {
    const before = message.reactions ?? [];
    setMessages((current) => current?.map((item) => (item.id === message.id ? { ...item, reactions: applyReaction(item.reactions ?? [], emoji, true) } : item)) ?? current);
    try {
      await appFetch(`/api/chat/${id}/message-actions`, { method: "POST", body: { action: "react", messageId: message.id, emoji } });
      void channelRef.current?.send({ type: "broadcast", event: "reaction", payload: { userId: user.id, messageId: message.id, emoji } });
    } catch (reactError) {
      setMessages((current) => current?.map((item) => (item.id === message.id ? { ...item, reactions: before } : item)) ?? current);
      toast.error(reactError instanceof Error ? reactError.message : "Your reaction couldn't be saved.");
    }
  }

  async function setPin(message: LocalMessage, pin: boolean) {
    try {
      const saved = await appFetch<ChatMessage | null>(`/api/chat/${id}/message-actions`, { method: "POST", body: { action: "pin", messageId: message.id, pinned: pin } });
      if (!saved) return;
      setMessages((current) => merge(current ?? [], [saved]));
      setPinned((current) => withPin(current, saved));
      setPinIndex(0);
      setSavedKey((key) => key + 1);
      void channelRef.current?.send({ type: "broadcast", event: "message", payload: toRow(saved, message.mine ? user.id : person.id) });
      toast.success(pin ? "Message pinned for both of you." : "Message unpinned.");
    } catch (pinError) {
      toast.error(pinError instanceof Error ? pinError.message : "The pin couldn't be saved.");
    }
  }

  async function setStars(items: LocalMessage[], star: boolean) {
    const ids = items.map((item) => item.id);
    setMessages((current) => current?.map((item) => (ids.includes(item.id) ? { ...item, starred: star } : item)) ?? current);
    try {
      await appFetch(`/api/chat/${id}/message-actions`, { method: "POST", body: { action: "star", ids, starred: star } });
      setSavedKey((key) => key + 1);
      toast.success(star ? (ids.length === 1 ? "Message starred." : `${ids.length} messages starred.`) : ids.length === 1 ? "Star removed." : "Stars removed.");
    } catch (starError) {
      setMessages((current) => current?.map((item) => (ids.includes(item.id) ? { ...item, starred: !star } : item)) ?? current);
      toast.error(starError instanceof Error ? starError.message : "Unable to update your stars.");
    }
  }

  function toggleMute() {
    const now = toggleMutedChat(id);
    toast.success(now ? `Notifications from ${firstName} are muted on this device.` : `Notifications from ${firstName} are on.`);
  }

  function openSearch() {
    setSelected(null);
    setSearchOpen(true);
  }

  function closeSearch() {
    setSearchOpen(false);
    setTerm("");
    setMatchIndex(0);
  }

  function toggleSelect(message: LocalMessage) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(message.id)) next.delete(message.id);
      else if (next.size < MAX_SELECTED) next.add(message.id);
      else toast.error(`You can select up to ${MAX_SELECTED} messages.`);
      return next.size ? next : null;
    });
  }

  const selectedMessages = messages?.filter((item) => selected?.has(item.id)) ?? [];

  function copySelected() {
    const lines = selectedMessages.filter((item) => item.content).map((item) => `${item.mine ? "You" : firstName} (${new Date(item.createdAt).toLocaleString()}): ${item.content}`);
    void copyText(lines.join("\n"), lines.length === 1 ? "Message copied." : `${lines.length} messages copied.`);
    setSelected(null);
  }

  async function deleteMessages(scope: "me" | "everyone") {
    const items = deleting ?? [];
    if (!items.length) return;
    const ids = items.map((item) => item.id);
    try {
      await appFetch(`/api/chat/${id}/messages`, { method: "DELETE", body: { ids, scope } });
      if (scope === "everyone") {
        const removed = items.map((item) => ({ ...item, deleted: true, content: "", mediaUrl: null, editedAt: null }));
        setMessages((current) => merge(current ?? [], removed));
        setPinned((current) => current.filter((item) => !ids.includes(item.id)));
        // Their screen updates now rather than waiting for the database.
        for (const item of removed) void channelRef.current?.send({ type: "broadcast", event: "message", payload: toRow(item, user.id) });
      } else {
        for (const messageId of ids) hiddenIds.current.add(messageId);
        setMessages((current) => current?.filter((item) => !ids.includes(item.id)) ?? current);
      }
      setMediaKey((key) => key + 1);
      toast.success(ids.length === 1 ? "Message deleted." : `${ids.length} messages deleted.`);
      setDeleting(null);
      setSelected(null);
    } catch (deleteError) {
      toast.error(deleteError instanceof Error ? deleteError.message : "Unable to delete.");
    }
  }

  async function saveEdit(content: string) {
    const target = editing;
    if (!target) return;
    setEditing(null);
    const previous = target.content;
    setMessages((current) => current?.map((item) => (item.id === target.id ? { ...item, content, editedAt: new Date().toISOString() } : item)) ?? current);
    try {
      const saved = await appFetch<ChatMessage>(`/api/chat/${id}/messages`, { method: "PATCH", body: { id: target.id, content } });
      setMessages((current) => merge(current ?? [], [saved]));
      void channelRef.current?.send({ type: "broadcast", event: "message", payload: toRow(saved, user.id) });
    } catch (editError) {
      setMessages((current) => current?.map((item) => (item.id === target.id ? { ...item, content: previous, editedAt: target.editedAt } : item)) ?? current);
      toast.error(editError instanceof Error ? editError.message : "Unable to edit this message.");
    }
  }

  /** Scrolls to a message and flashes it, loading older messages first when needed. */
  async function jumpTo(messageId: string) {
    let list = messages ?? [];
    let more = hasMore;
    for (let page = 0; !list.some((item) => item.id === messageId) && more && page < JUMP_MAX_PAGES; page++) {
      const oldest = list.find((item) => !item.pending);
      if (!oldest) break;
      try {
        const detail = await appFetch<ConversationDetail>(`/api/chat/${id}?before=${encodeURIComponent(oldest.createdAt)}`);
        list = merge(list, detail.messages);
        more = detail.hasMore;
      } catch {
        break;
      }
    }
    if (!list.some((item) => item.id === messageId)) return void toast.error("That message isn't available any more.");
    if (list !== messages) {
      setMessages(list);
      setHasMore(more);
    }
    if (!isWide) togglePanel(false);
    window.requestAnimationFrame(() => {
      document.getElementById(`msg-${messageId}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      setHighlight(messageId);
      window.clearTimeout(highlightTimer.current);
      highlightTimer.current = window.setTimeout(() => setHighlight(null), HIGHLIGHT_MS);
    });
  }

  // Escape leaves selection mode.
  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  useEffect(() => () => window.clearTimeout(highlightTimer.current), []);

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

  // Wide screens remember whether the side panel was open. Smaller screens show it as a sheet that only opens when asked, so a chat always opens on the messages.
  function togglePanel(next = !(isWide ? panelOpen : sheetOpen)) {
    if (!isWide) return setSheetOpen(next);
    setPanelOpen(next);
    store(PANEL_OPEN_KEY, next ? "1" : "0");
  }

  function openTab(next: PanelTab) {
    setPanelView("room");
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
  const showPanel = hasSwap && (isWide ? panelOpen : sheetOpen);
  const avatar = <PersonAvatar person={person} size="sm" />;
  const closedText = open ? null : summary.state === "locked" && summary.lockReason ? `${CHAT_STATE_TEXT.locked} Reason: ${summary.lockReason}` : CHAT_STATE_TEXT[summary.state as Exclude<ChatState, "open">];
  const aiView = panelView === "ai";
  const panel = (panelId: string) =>
    aiView ? (
      <AiPanel ai={ai} inDrawer={panelId === "room-drawer"} onClose={() => togglePanel(false)} onShared={postShared} open={open} partnerName={person.name} />
    ) : (
      <RoomPanel api={room} id={panelId} info={info} mediaKey={mediaKey} onSchedule={() => setScheduling(true)} onShowInChat={(messageId) => void jumpTo(messageId)} onTab={setTab} pinned={pinned} savedKey={savedKey} tab={tab} />
    );

  // Your private @ai questions and answers sit between the messages, only on your screen.
  const timeline = useMemo<TimelineItem[]>(() => {
    if (!messages) return [];
    const oldest = hasMore && messages[0] ? Date.parse(messages[0].createdAt) : 0;
    const base = { conversationId: id, type: "text" as const, mediaUrl: null, deliveredAt: null, readAt: null, deleted: false, replyToId: null, editedAt: null, pinnedAt: null, reactions: [], starred: false };
    const extra = ai.inline
      .filter((item) => Date.parse(item.createdAt) >= oldest)
      .flatMap((item): TimelineItem[] => {
        const tag = { exchangeId: item.id, pending: item.pending, sharedMessageId: item.sharedMessageId };
        const question: TimelineItem = { ...base, id: `aiq-${item.id}`, mine: true, content: item.question, createdAt: item.createdAt, aiPrivate: { ...tag, role: "question" } };
        if (item.pending) return [question];
        return [question, { ...base, id: `aia-${item.id}`, mine: false, content: item.answer, createdAt: new Date(Date.parse(item.createdAt) + 1).toISOString(), ai: { prompt: item.question }, aiPrivate: { ...tag, role: "answer" } }];
      });
    return extra.length ? [...messages, ...extra].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt)) : messages;
  }, [messages, ai.inline, hasMore, id]);
  const byId = new Map((messages ?? []).map((item) => [item.id, item]));
  const needle = term.trim().toLowerCase();
  const matches = needle.length >= 2 ? (messages ?? []).filter((item) => !item.deleted && item.type !== "system" && item.content.toLowerCase().includes(needle)) : [];
  const activeMatch = matches.length ? matches[Math.min(matchIndex, matches.length - 1)] : null;
  const shownPin = pinned.length ? pinned[pinIndex % pinned.length] : null;
  const allStarred = selectedMessages.length > 0 && selectedMessages.every((item) => item.starred);
  const viewerImages: ViewerImage[] = [...(messages ?? []).filter((item) => item.type === "image" && item.mediaUrl && !item.deleted && !item.pending).map((item) => ({ id: item.id, url: item.mediaUrl!, caption: item.content, createdAt: item.createdAt, by: item.mine ? "You" : person.name }))];

  return (
    <div className={cn("flex h-full min-w-0", resizing && "cursor-col-resize select-none")} ref={rootRef}>
      <section aria-label={`Chat with ${person.name}`} className="relative flex h-full min-w-0 flex-1 flex-col">
        {selected && (
          <div className="flex h-16 shrink-0 animate-in items-center gap-2 border-b border-(--line) bg-(--surface) px-3 duration-150 fade-in sm:px-4">
            <Button aria-label="Cancel selection" onClick={() => setSelected(null)} size="icon-sm" type="button" variant="ghost">
              <X size={18} />
            </Button>
            <strong className="flex-1 text-sm font-bold">{selected.size} selected</strong>
            <Button onClick={() => { void setStars(selectedMessages, !allStarred); setSelected(null); }} size="sm" title={allStarred ? "Remove stars" : "Star"} type="button" variant="outline">
              {allStarred ? <StarOff size={15} /> : <Star size={15} />} <span className="hidden sm:inline">{allStarred ? "Unstar" : "Star"}</span>
            </Button>
            <Button disabled={!selectedMessages.some((item) => item.content)} onClick={copySelected} size="sm" type="button" variant="outline">
              <Copy size={15} /> <span className="hidden sm:inline">Copy</span>
            </Button>
            <Button onClick={() => setDeleting(selectedMessages)} size="sm" type="button" variant="destructive">
              <Trash2 size={15} /> <span className="hidden sm:inline">Delete</span>
            </Button>
          </div>
        )}
        {searchOpen && !selected && (
          <div className="flex h-16 shrink-0 animate-in items-center gap-2 border-b border-(--line) bg-(--surface) px-3 duration-150 fade-in sm:px-4">
            <span className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <input
                aria-label="Search this chat"
                autoFocus
                className="h-9 w-full rounded-lg border border-(--line-strong) bg-(--surface) pr-3 pl-9 text-sm outline-none transition duration-150 focus:border-(--primary-solid) focus:ring-4 focus:ring-(--glow)"
                onChange={(event) => { setTerm(event.target.value); setMatchIndex(0); }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") closeSearch();
                  if (event.key === "Enter" && matches.length) {
                    const next = (matchIndex + (event.shiftKey ? matches.length - 1 : 1)) % matches.length;
                    setMatchIndex(next);
                    void jumpTo(matches[next].id);
                  }
                }}
                placeholder="Search messages"
                value={term}
              />
            </span>
            <span className="w-14 shrink-0 text-center text-xs text-(--text-muted) tabular-nums">{needle.length >= 2 ? (matches.length ? `${Math.min(matchIndex, matches.length - 1) + 1} of ${matches.length}` : "None") : ""}</span>
            <Button aria-label="Previous match" disabled={!matches.length} onClick={() => { const next = (matchIndex + matches.length - 1) % matches.length; setMatchIndex(next); void jumpTo(matches[next].id); }} size="icon-sm" type="button" variant="ghost"><ChevronUp size={17} /></Button>
            <Button aria-label="Next match" disabled={!matches.length} onClick={() => { const next = (matchIndex + 1) % matches.length; setMatchIndex(next); void jumpTo(matches[next].id); }} size="icon-sm" type="button" variant="ghost"><ChevronDown size={17} /></Button>
            <Button aria-label="Close search" onClick={closeSearch} size="icon-sm" type="button" variant="ghost"><X size={17} /></Button>
          </div>
        )}
        <header className={cn("flex h-14 shrink-0 items-center gap-1.5 border-b border-(--line) bg-(--surface) px-1.5 sm:h-16 sm:gap-2 sm:px-4", (selected || searchOpen) && "hidden")}>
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
            {muted && <BellOff aria-label="Muted" className="mr-1 text-(--text-subtle)" size={15} />}
            <Button aria-label="Search in chat" className="hidden sm:inline-flex" onClick={openSearch} size="icon-sm" title="Search in chat" type="button" variant="ghost">
              <Search size={17} />
            </Button>
            {hasSwap && (
              <>
                {/* Phones get the call as a plain icon, the way messaging apps show it. */}
                <Button asChild className="sm:hidden" size="icon-sm" variant="ghost">
                  <Link aria-label="Start a video call" href={`/call/chat-${id}`}>
                    <Video size={19} />
                  </Link>
                </Button>
                <Button asChild className="hidden sm:inline-flex" size="sm" variant="outline">
                  <Link href={`/call/chat-${id}`} title={open ? "Start a video call" : "This chat is closed"}>
                    <Video size={15} /> <span className="hidden md:inline">Call</span>
                  </Link>
                </Button>
                <Button aria-expanded={showPanel && aiView} aria-label="Open Skill-Verse AI" className={cn(showPanel && aiView && "bg-(--primary-soft) text-(--on-primary-soft)")} onClick={() => { if (showPanel && aiView) togglePanel(false); else { setPanelView("ai"); togglePanel(true); } }} size="icon-sm" title="Skill-Verse AI: notes, plans and summaries of this chat" type="button" variant="ghost">
                  <Sparkles size={17} />
                </Button>
                <Button aria-label="Schedule a session" className="hidden sm:inline-flex" disabled={!open} onClick={() => setScheduling(true)} size="icon-sm" title="Schedule a session" type="button" variant="ghost">
                  <CalendarPlus size={17} />
                </Button>
                <Button aria-label="Leave a review" className="hidden sm:inline-flex" onClick={() => openTab("Review")} size="icon-sm" title="Reviews" type="button" variant="ghost">
                  <Star size={17} />
                </Button>
                <Button
                  aria-expanded={showPanel && !aiView}
                  aria-label={`${showPanel ? "Hide" : "Show"} swap plan, ${percent}% done`}
                  className={cn("gap-1.5 px-2 max-sm:border-transparent max-sm:bg-transparent max-sm:shadow-none", showPanel && !aiView && "border-(--primary-solid) bg-(--primary-soft)")}
                  onClick={() => { if (showPanel && !aiView) togglePanel(false); else { setPanelView("room"); togglePanel(true); } }}
                  size="sm"
                  title={showPanel ? "Hide swap plan" : "Show swap plan"}
                  type="button"
                  variant="outline"
                >
                  <ProgressRing label="" percent={percent} size={20} />
                  <span className="hidden sm:inline">Plan</span>
                  <span className="hidden text-xs font-semibold text-(--text-muted) tabular-nums sm:inline">{percent}%</span>
                  {needsReply.length > 0 && <span aria-label="A session needs your reply" className="size-2 rounded-full bg-(--warning)" />}
                </Button>
              </>
            )}
            <HeaderMenu blocked={summary.state === "blocked_by_you"} muted={muted} onBlock={toggleBlock} onMute={toggleMute} onProfile={() => setProfileOpen(true)} onReport={() => setReport({ message: null })} onReview={() => openTab("Review")} onSaved={() => openTab("Saved")} onSchedule={() => setScheduling(true)} onAiSettings={() => setAiSettingsOpen(true)} onSearch={openSearch} onWallpaper={() => setWallpaperOpen(true)} />
          </div>
        </header>

        {shownPin && (
          <div className="flex shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface) py-1.5 pr-2 pl-3 sm:pl-4">
            {pinned.length > 1 && (
              <span aria-hidden className="grid h-8 shrink-0 gap-0.5">
                {pinned.map((item) => <span className={cn("w-[3px] rounded-full", item.id === shownPin.id ? "bg-(--primary-solid)" : "bg-(--line-strong)")} key={item.id} />)}
              </span>
            )}
            <button
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md py-0.5 text-left"
              onClick={() => {
                void jumpTo(shownPin.id);
                setPinIndex((value) => value + 1);
              }}
              title={pinned.length > 1 ? "Show in chat, then the next pin" : "Show in chat"}
              type="button"
            >
              <Pin className="shrink-0 text-(--primary-text)" size={14} />
              <span className="grid min-w-0">
                <small className="text-[11px] font-semibold text-(--primary-text)">Pinned{pinned.length > 1 ? ` · ${(pinIndex % pinned.length) + 1} of ${pinned.length}` : ""}</small>
                <span className="truncate text-[13px]">{messagePreview(shownPin) || "Photo"}</span>
              </span>
            </button>
            {open && (
              <Button aria-label="Unpin this message" onClick={() => void setPin(shownPin, false)} size="icon-xs" title="Unpin" type="button" variant="ghost">
                <X size={14} />
              </Button>
            )}
          </div>
        )}

        {hasSwap && focus.some((item) => item.goal) && (
          <div className="hidden shrink-0 grid-cols-1 gap-px border-b border-(--line) bg-(--line) sm:grid sm:grid-cols-2">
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
          <button className="flex shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface-2) px-3 py-2 text-left text-[13px] max-sm:text-[12.5px] sm:px-4 transition-colors duration-150 hover:bg-(--surface-3)" onClick={() => openTab("Sessions")} type="button">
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
          <div aria-label="Messages" className={cn("h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2.5 py-2 transition-colors duration-300 sm:px-4 sm:py-3", wallpaperClass)} onScroll={handleScroll} ref={scrollerRef} role="log">
            {error && <ErrorNote message={error} />}
            {!messages && !error && <RowsSkeleton label="Loading messages" rows={4} />}

            {messages && (
              <>
                {searchOpen && hasMore && needle.length >= 2 && (
                  <p className="mb-2 text-center text-xs text-(--text-muted)">Search covers the messages loaded so far. Load earlier messages to search further back.</p>
                )}
                {hasMore && (
                  <div className="mb-3 flex h-8 justify-center">
                    {loadingOlder ? (
                      <span className="inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--surface) px-3 py-1 text-xs font-semibold text-(--text-muted) shadow-(--shadow-sm)">
                        <Loader2 className="animate-spin" size={13} /> Loading earlier messages
                      </span>
                    ) : (
                      <Button onClick={() => void loadOlder()} size="xs" type="button" variant="ghost">Load earlier messages</Button>
                    )}
                  </div>
                )}
                {!hasMore && messages.length > 0 && (
                  <p className="mb-3 text-center text-[11.5px] text-(--text-subtle)">This is the start of your chat with {firstName}.</p>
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
                    {timeline.map((message, index) => {
                      const previous = timeline[index - 1];
                      const showDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
                      const grouped = !showDay && previous.mine === message.mine && previous.type !== "system" && message.type !== "system" && !previous.ai && !message.ai && !previous.aiPrivate && !message.aiPrivate && new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < GROUP_WITHIN_MS;

                      return (
                        <motion.li animate={{ opacity: 1, y: 0 }} className={cn("scroll-mt-24", !grouped && (message.type === "system" || previous?.type === "system" ? "mt-1.5" : "mt-2"))} id={`msg-${message.id}`} initial={{ opacity: 0, y: 6 }} key={message.id} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
                          {showDay && (
                            <div className="my-2 flex justify-center">
                              <span className="rounded-full border border-(--line) bg-(--surface) px-3 py-1 text-[11.5px] font-semibold text-(--text-muted) shadow-(--shadow-sm)">{dayLabel(message.createdAt)}</span>
                            </div>
                          )}
                          {message.ai ? (
                            <AiAnswerBubble
                              askedBy={message.aiPrivate || message.mine ? "you" : firstName}
                              content={message.content}
                              createdAt={message.createdAt}
                              highlighted={highlight === message.id || activeMatch?.id === message.id}
                              onDelete={() => (message.aiPrivate ? void ai.remove(message.aiPrivate.exchangeId, "answer") : setDeleting([message]))}
                              onShare={message.aiPrivate && open ? () => void shareInline(message.aiPrivate!.exchangeId) : undefined}
                              prompt={!message.aiPrivate && previous?.id !== message.replyToId ? message.ai.prompt : null}
                              scope={message.aiPrivate ? "private" : "shared"}
                              shared={Boolean(message.aiPrivate?.sharedMessageId)}
                            />
                          ) : message.aiPrivate ? (
                            <AiPrivateQuestion createdAt={message.createdAt} highlighted={highlight === message.id} pending={message.aiPrivate.pending} question={message.content} />
                          ) : (
                          <MessageBubble
                            avatar={avatar}
                            canEdit={canEditMessage(message)}
                            canReact={open}
                            grouped={grouped}
                            highlighted={highlight === message.id || activeMatch?.id === message.id}
                            message={message}
                            name={person.name}
                            onAction={handleAction}
                            onJumpTo={(messageId) => void jumpTo(messageId)}
                            onOpenImage={(item) => setViewerId(item.id)}
                            onReact={(item, emoji) => void react(item, emoji)}
                            searchTerm={needle.length >= 2 ? term : undefined}
                            onRetry={retry}
                            onToggleSelect={toggleSelect}
                            quote={message.replyToId ? (byId.get(message.replyToId) ? quoteFor(byId.get(message.replyToId)!) : { id: message.replyToId, name: "Earlier message", preview: "Tap to find it" }) : null}
                            selected={Boolean(selected?.has(message.id))}
                            selecting={Boolean(selected)}
                          />
                          )}
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                  {(aiAnswering || partnerAiThinking) && <li className="mt-2"><AiThinkingRow label={aiAnswering ? "Skill-Verse AI is answering" : `Skill-Verse AI is answering ${firstName}`} /></li>}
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
          <Composer
            editing={editing ? { id: editing.id, content: editing.content } : null}
            key={editing?.id ?? "new"}
            name={firstName}
            onCancelEdit={() => setEditing(null)}
            onCancelReply={() => setReplyTo(null)}
            onSaveEdit={(content) => void saveEdit(content)}
            ai={{ enabled: aiReady, hint: prefs.aiVisibility === "private" ? "only you will see it" : prefs.aiVisibility === "shared" && open ? `${firstName} will see it too` : prefs.aiVisibility === "shared" ? "only you will see it (this chat is closed)" : "you'll choose who sees it" }}
            onSchedule={hasSwap ? () => setScheduling(true) : undefined}
            onSend={send}
            onTyping={sendTyping}
            draftKey={id}
            reply={replyTo ? quoteFor(replyTo) : null}
          />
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
          aria-label={aiView ? "Skill-Verse AI" : "Swap plan"}
          className={cn("h-full shrink-0 overflow-hidden bg-(--bg) ease-smooth motion-reduce:transition-none", !resizing && "transition-[width] duration-300")}
          inert={!showPanel}
          style={{ width: showPanel ? panelWidth : 0, maxWidth: `calc(100% - ${CHAT_MIN_WIDTH}px)` }}
        >
          <div className="h-full min-w-[300px]" style={{ width: panelWidth }}>{panel("room-panel")}</div>
        </aside>
      )}

      <BottomSheet onClose={() => setWallpaperOpen(false)} open={wallpaperOpen} title="Chat wallpaper">
        <p className="mb-3 text-[13px] text-(--text-muted)">Applies to all your chats on this device.</p>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {CHAT_WALLPAPERS.map((item) => (
            <button
              aria-pressed={prefs.wallpaper === item.id}
              className={cn("grid gap-1.5 rounded-xl border-2 p-1 text-[12.5px] font-semibold transition-colors duration-150", prefs.wallpaper === item.id ? "border-(--primary-solid)" : "border-transparent")}
              key={item.id}
              onClick={() => setChatWallpaper(item.id)}
              type="button"
            >
              <span className={cn("grid h-20 place-items-end rounded-lg border border-(--line) p-1.5", item.className)}>
                <span className="h-3 w-10 rounded-full bg-(--primary-soft) shadow-(--shadow-sm)" />
              </span>
              {item.label}
            </button>
          ))}
        </div>
      </BottomSheet>

      <Drawer label={aiView ? "Skill-Verse AI" : "Swap plan"} onClose={() => togglePanel(false)} open={showPanel && !isWide}>
        {panel("room-drawer")}
      </Drawer>

      <PersonDrawer onClose={() => setProfileOpen(false)} onRequest={() => setProfileOpen(false)} personId={profileOpen ? person.id : null} />

      <Modal description={`${firstName} gets it in the chat and can accept or decline.`} onClose={() => setScheduling(false)} open={scheduling} title="Schedule a session">
        {scheduling && <ScheduleForm goals={goals} info={info} onClose={() => setScheduling(false)} onSubmit={async (meeting) => { const done = await room.proposeMeeting(meeting); if (done) setTab("Sessions"); return done; }} />}
      </Modal>

      <Modal description="Reports go to the Skill-Verse admin team." onClose={() => setReport(null)} open={Boolean(report)} title={report?.message ? "Report this message" : `Report ${person.name}`}>
        <ReportForm aboutMessage={Boolean(report?.message)} name={firstName} onClose={() => setReport(null)} onSubmit={sendReport} />
      </Modal>

      <Modal description="When your message was sent, reached them and was read." onClose={() => setInfoFor(null)} open={Boolean(infoFor)} title="Message info">
        {infoFor && (
          <div className="grid gap-3">
            <p className="line-clamp-3 rounded-xl bg-(--primary-soft) px-3.5 py-2 text-sm">{messagePreview(infoFor) || "Photo"}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-(--text-muted)">Sent</dt>
              <dd className="text-right font-medium">{longWhen(infoFor.createdAt)}</dd>
              <dt className="text-(--text-muted)">Delivered</dt>
              <dd className="text-right font-medium">{longWhen(infoFor.deliveredAt)}</dd>
              <dt className="text-(--text-muted)">Read</dt>
              <dd className="text-right font-medium">{longWhen(infoFor.readAt)}</dd>
              {infoFor.editedAt && (
                <>
                  <dt className="text-(--text-muted)">Edited</dt>
                  <dd className="text-right font-medium">{formatTime(infoFor.editedAt)}</dd>
                </>
              )}
            </dl>
          </div>
        )}
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />

      <AiVisibilityDialog
        onChoose={(visibility, remember) => {
          const text = aiAsk;
          setAiAsk(null);
          if (remember) setAiVisibility(visibility);
          if (text) void runAi(text, visibility);
        }}
        onClose={() => setAiAsk(null)}
        open={Boolean(aiAsk)}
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

      <ImageViewer images={viewerImages} onClose={() => setViewerId(null)} onShowInChat={(messageId) => void jumpTo(messageId)} startId={viewerId} />

      <Modal
        description={deleting && canDeleteForEveryone(deleting) ? `Delete for everyone removes ${deleting.length === 1 ? "it" : "them"} for ${firstName} too.` : `${deleting && deleting.length > 1 ? "These are" : "This is"} only removed from your view. ${firstName} still sees ${deleting && deleting.length > 1 ? "them" : "it"}.`}
        onClose={() => setDeleting(null)}
        open={Boolean(deleting)}
        title={deleting && deleting.length > 1 ? `Delete ${deleting.length} messages?` : "Delete message?"}
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setDeleting(null)} type="button" variant="outline">Cancel</Button>
          <Button onClick={() => void deleteMessages("me")} type="button" variant="outline">Delete for me</Button>
          {deleting && canDeleteForEveryone(deleting) && (
            <Button onClick={() => void deleteMessages("everyone")} type="button" variant="destructive">Delete for everyone</Button>
          )}
        </div>
      </Modal>
    </div>
  );
}
