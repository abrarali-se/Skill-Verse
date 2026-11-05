"use client";

import { ArrowLeft, ArrowLeftRight, Ban, CalendarPlus, CheckCircle2, Eye, EyeOff, Flag, Lock, LogOut, MessagesSquare, MoreHorizontal, Search, ShieldCheck, Star, Target, Video } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Drawer } from "@/components/app-ui/drawer";
import { Modal } from "@/components/app-ui/modal";
import { Avatar, Badge, EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CallRoom } from "./call-room";
import { Composer } from "./composer";
import { PlanPanel, type PanelTab } from "./plan-panel";
import { ProgressRing, RoomAvatar } from "./room-parts";
import { formatTime, roomProgress, type AiVisibility, type Goal, type RoomMessage, type SwapRoom, type SwapSession } from "./sample-data";
import { Timeline, type TimelineActions } from "./timeline";
import { useSwapRooms, type NewSession, type OutgoingMessage, type SwapRoomsApi } from "./use-swap-rooms";

const mentionsAi = (text: string) => /(^|\s)@ai\b/i.test(text);
// From this width the plan opens beside the chat. Below it, the plan slides over the chat.
const WIDE_QUERY = "(min-width: 1200px)";
const PANEL_DEFAULT_WIDTH = 360;
const PANEL_MIN_WIDTH = 300;
const PANEL_MAX_WIDTH = 680;
const CHAT_MIN_WIDTH = 420;
const RESIZE_KEY_STEP = 24;
const PANEL_WIDTH_KEY = "sv-swap-plan-width";

function readSavedWidth() {
  try {
    const saved = Number(window.localStorage.getItem(PANEL_WIDTH_KEY));
    return saved >= PANEL_MIN_WIDTH && saved <= PANEL_MAX_WIDTH ? saved : PANEL_DEFAULT_WIDTH;
  } catch {
    return PANEL_DEFAULT_WIDTH;
  }
}

function saveWidth(width: number) {
  try {
    window.localStorage.setItem(PANEL_WIDTH_KEY, String(width));
  } catch {
    // Storage can be blocked. The width still applies until the page reloads.
  }
}

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(WIDE_QUERY);

  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useIsWide() {
  return useSyncExternalStore(subscribeToWidth, () => window.matchMedia(WIDE_QUERY).matches, () => true);
}

function nextSessionOf(room: SwapRoom) {
  return room.sessions.filter((session) => session.status === "confirmed").sort((a, b) => a.when.localeCompare(b.when))[0] ?? null;
}

function RoomListItem({ room, active, onSelect }: { room: SwapRoom; active: boolean; onSelect: () => void }) {
  const { percent } = roomProgress(room);
  const last = room.messages.at(-1);
  const subtitle = room.state === "request" ? "Sent you a swap request" : `${room.youTeach} ⇄ ${room.youLearn}`;

  return (
    <li>
      <button
        aria-current={active ? "true" : undefined}
        className={cn("relative flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)", !active && "hover:bg-(--surface-2)")}
        onClick={onSelect}
        type="button"
      >
        {active && <motion.span className="absolute inset-0 rounded-lg bg-(--primary-soft)" layoutId="room-active" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
        <span className="relative shrink-0">
          <RoomAvatar room={room} size="md" />
          {room.partner.online && <span aria-label="Online" className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-(--surface) bg-(--success)" />}
        </span>
        <span className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <strong className="truncate text-sm font-bold">{room.partner.name}</strong>
            {last && <small className="shrink-0 text-[11.5px] text-(--text-subtle)">{formatTime(last.createdAt)}</small>}
          </span>
          <span className={cn("truncate text-[13px]", room.unread ? "font-semibold text-(--text)" : "text-(--text-muted)")}>{subtitle}</span>
        </span>
        {room.unread > 0 && (
          <span className="relative grid h-4.5 min-w-4.5 shrink-0 place-items-center rounded-full bg-(--primary-solid) px-1 text-[10.5px] font-bold text-(--on-primary)">
            {room.unread}<span className="sr-only"> unread</span>
          </span>
        )}
        {room.state === "active" && !room.unread && (
          <span className="relative"><ProgressRing percent={percent} size={32} /></span>
        )}
      </button>
    </li>
  );
}

/** Keeps what the two people are working on in view above the conversation. */
function FocusBar({ room, onToggle }: { room: SwapRoom; onToggle: (goal: Goal) => void }) {
  const items = (["me", "them"] as const).map((teacher) => ({ teacher, goal: room.goals.find((goal) => goal.teacher === teacher && !goal.done) ?? null }));
  const partner = room.partner.name.split(" ")[0];

  if (items.every((item) => !item.goal)) return null;

  return (
    <div className="grid shrink-0 grid-cols-1 gap-px border-b border-(--line) bg-(--line) sm:grid-cols-2">
      {items.map(({ teacher, goal }, index) => (
        <div className={cn("min-w-0 items-center gap-2.5 bg-(--surface) px-4 py-2", index === 0 ? "flex" : "hidden sm:flex")} key={teacher}>
          <Target className="shrink-0 text-(--primary-text)" size={15} />
          <span className="grid min-w-0 flex-1">
            <small className="text-[11px] font-semibold text-(--text-subtle)">{teacher === "me" ? `You're teaching ${partner}` : `${partner} is teaching you`}</small>
            <span className="truncate text-[13px] font-semibold">{goal ? goal.title : "All goals done"}</span>
          </span>
          {goal && (
            <Button onClick={() => onToggle(goal)} size="xs" title="Mark this goal as done" type="button" variant="outline">
              <CheckCircle2 size={13} /> Done
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

function RequestScreen({ room, onAccept, onDecline }: { room: SwapRoom; onAccept: () => void; onDecline: () => void }) {
  const partner = room.partner;

  return (
    <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-4">
      <div className="w-full max-w-lg animate-in rounded-xl border border-(--line) bg-(--surface) p-6 text-center shadow-(--shadow-md) duration-300 fade-in slide-in-from-bottom-1">
        <div className="flex justify-center"><Avatar initials={partner.initials} size="lg" url={null} /></div>
        <h2 className="mt-3 font-heading text-xl font-extrabold">{partner.name} wants to swap</h2>
        <p className="mt-1 flex items-center justify-center gap-3 text-[13px] text-(--text-muted)">
          <span className="inline-flex items-center gap-1"><ShieldCheck size={14} /> Trust {partner.trust}</span>
          <span className="inline-flex items-center gap-1"><Star size={14} /> {partner.rating} from {partner.totalSessions} sessions</span>
        </p>

        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-lg bg-(--surface-2) p-4">
          <span className="grid"><small className="text-xs text-(--text-subtle)">You teach</small><strong className="text-sm font-bold">{room.youTeach}</strong></span>
          <ArrowLeftRight className="text-(--primary-text)" size={18} />
          <span className="grid"><small className="text-xs text-(--text-subtle)">You learn</small><strong className="text-sm font-bold">{room.youLearn}</strong></span>
        </div>

        {room.intro && <p className="mt-4 text-sm leading-relaxed text-(--text-muted)">&ldquo;{room.intro}&rdquo;</p>}

        <div className="mt-5 flex justify-center gap-2">
          <Button onClick={onDecline} type="button" variant="outline">Decline</Button>
          <Button onClick={onAccept} type="button">Accept and open room</Button>
        </div>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-(--text-subtle)">
          <Lock size={12} /> The chat opens only after you both accept.
        </p>
      </div>
    </div>
  );
}

function RoomMenu({ onReport, onBlock, onEnd, onReview, onSchedule }: { onReport: () => void; onBlock: () => void; onEnd: () => void; onReview: () => void; onSchedule: () => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClick(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClick);
    window.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const items = [
    { label: "Schedule a session", icon: CalendarPlus, action: onSchedule, className: "sm:hidden" },
    { label: "Leave a review", icon: Star, action: onReview, className: "sm:hidden" },
    { label: "End this swap", icon: LogOut, action: onEnd },
    { label: "Report", icon: Flag, action: onReport, danger: true },
    { label: "Block", icon: Ban, action: onBlock, danger: true },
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

function ScheduleForm({ room, onClose, onSubmit }: { room: SwapRoom; onClose: () => void; onSubmit: (details: NewSession) => void }) {
  const partner = room.partner.name.split(" ")[0];
  const [teacher, setTeacher] = useState<Goal["teacher"]>("me");
  const topics = room.goals.filter((goal) => goal.teacher === teacher && !goal.done).map((goal) => goal.title);
  const [topic, setTopic] = useState(topics[0] ?? "");
  const [date, setDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  });
  const [time, setTime] = useState("19:00");
  const [minutes, setMinutes] = useState("60");
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  function handleTeacher(value: string) {
    const next = value as Goal["teacher"];
    setTeacher(next);
    setTopic(room.goals.find((goal) => goal.teacher === next && !goal.done)?.title ?? "");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topic.trim()) return;

    onSubmit({ topic: topic.trim(), when: new Date(`${date}T${time}`).toISOString(), minutes: Number(minutes), teacher });
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <Select label="Who teaches in this session?" onChange={handleTeacher} options={[{ value: "me", label: `You teach ${room.youTeach}` }, { value: "them", label: `${partner} teaches ${room.youLearn}` }]} value={teacher} />
      <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
        What will you cover?
        <Input className="h-10 font-normal text-(--text)" list="session-topics" maxLength={100} onChange={(event) => setTopic(event.target.value)} placeholder="For example: useEffect" required value={topic} />
        <datalist id="session-topics">{topics.map((item) => <option key={item} value={item} />)}</datalist>
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">Date<Input className="h-10 font-normal text-(--text)" min={today} onChange={(event) => setDate(event.target.value)} required type="date" value={date} /></label>
        <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">Time<Input className="h-10 font-normal text-(--text)" onChange={(event) => setTime(event.target.value)} required type="time" value={time} /></label>
        <Select label="Length" onChange={setMinutes} options={[{ value: "30", label: "30 min" }, { value: "45", label: "45 min" }, { value: "60", label: "1 hour" }, { value: "90", label: "1.5 hours" }]} value={minutes} />
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button type="submit">Send to {partner}</Button>
      </div>
    </form>
  );
}

function TaskForm({ room, onClose, onSubmit }: { room: SwapRoom; onClose: () => void; onSubmit: (title: string) => void }) {
  const [title, setTitle] = useState("");

  return (
    <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); if (title.trim()) onSubmit(title.trim()); }}>
      <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
        What should {room.partner.name.split(" ")[0]} practise?
        <Input autoFocus className="h-10 font-normal text-(--text)" maxLength={120} onChange={(event) => setTitle(event.target.value)} placeholder="For example: Build a counter using useState" required value={title} />
      </label>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button type="submit">Send task</Button>
      </div>
    </form>
  );
}

const REPORT_REASONS = ["Harassment or abuse", "Spam or scam", "Didn't show up to sessions", "Inappropriate content", "Something else"];

function ReportForm({ room, onClose, onSubmit }: { room: SwapRoom; onClose: () => void; onSubmit: () => void }) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");

  return (
    <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <Select label="What happened?" onChange={setReason} options={REPORT_REASONS} value={reason} />
      <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
        More details (optional)
        <textarea className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal text-(--text) transition duration-150 outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={500} onChange={(event) => setDetails(event.target.value)} rows={3} value={details} />
      </label>
      <p className="flex items-start gap-2 text-xs text-(--text-muted)">
        <Eye className="mt-0.5 shrink-0" size={13} /> Filing a report lets an admin read this chat to review it. {room.partner.name.split(" ")[0]} won&apos;t be told who reported.
      </p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button type="submit" variant="destructive">Send report</Button>
      </div>
    </form>
  );
}

interface RoomProps {
  room: SwapRoom;
  api: SwapRoomsApi;
  aiVisibility: AiVisibility | null;
  composerKey: number;
  tab: PanelTab;
  setTab: (tab: PanelTab) => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  panelWidth: number;
  setPanelWidth: (width: number) => void;
  onSend: (message: OutgoingMessage) => boolean;
  onToggleAiVisibility: () => void;
}

function Room({ room, api, aiVisibility, composerKey, tab, setTab, panelOpen, setPanelOpen, panelWidth, setPanelWidth, onSend, onToggleAiVisibility }: RoomProps) {
  const isWide = useIsWide();
  const rootRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; width: number } | null>(null);
  const [resizing, setResizing] = useState(false);
  const [dialog, setDialog] = useState<"schedule" | "task" | "report" | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [call, setCall] = useState<{ topic: string; sessionId: string | null; teacher: Goal["teacher"] } | null>(null);
  const [finished, setFinished] = useState<{ topic: string; sessionId: string | null; teacher: Goal["teacher"]; minutes: number } | null>(null);
  const active = room.state === "active" && !room.blocked;
  const showPanel = panelOpen && room.state !== "request";
  const partner = room.partner.name.split(" ")[0];
  const next = nextSessionOf(room);
  const { percent } = roomProgress(room);

  const openPanel = (nextTab: PanelTab) => {
    setTab(nextTab);
    setPanelOpen(true);
  };

  function startCall(session?: SwapSession) {
    const focus = room.goals.find((goal) => !goal.done);
    if (!isWide) setPanelOpen(false);
    setCall(session ? { topic: session.topic, sessionId: session.id, teacher: session.teacher } : { topic: focus?.title ?? "Quick session", sessionId: null, teacher: focus?.teacher ?? "me" });
  }

  function askBlock() {
    setConfirm({
      title: `Block ${room.partner.name}?`,
      description: "They won't be able to message or call you, and won't be told. You can unblock them at any time.",
      confirmLabel: "Block",
      danger: true,
      onConfirm: () => {
        api.setRoomField(room.id, { blocked: true });
        toast.success(`${partner} was blocked.`);
      },
    });
  }

  function askEnd() {
    setConfirm({
      title: "End this swap?",
      description: "Your plan and chat stay here to read, but no new messages or sessions can be added.",
      confirmLabel: "End swap",
      danger: true,
      reason: "optional",
      onConfirm: () => {
        api.setRoomField(room.id, { state: "ended" });
        api.addEvent(room.id, "This swap was ended.");
      },
    });
  }

  function askDecline() {
    setConfirm({
      title: `Decline ${partner}'s request?`,
      description: "They'll be told that you declined.",
      confirmLabel: "Decline request",
      danger: true,
      onConfirm: () => {
        api.setRoomField(room.id, { state: "ended" });
        api.select(null);
        toast.success("The request was declined.");
      },
    });
  }

  const timelineActions: TimelineActions = {
    onToggleTask: (taskId) => api.toggleTask(room.id, taskId),
    onRespondSession: (session, accept) => api.respondToSession(room.id, session, accept),
    onJoinSession: startCall,
    onTogglePin: (messageId) => api.togglePin(room.id, messageId),
    onAddToPlan: (message: RoomMessage) => {
      const title = message.text.split("\n")[0].slice(0, 80);
      api.addGoal(room.id, message.sender === "them" ? "me" : "them", title);
      toast.success("Added to your plan.");
    },
  };

  function clampWidth(width: number) {
    const available = (rootRef.current?.clientWidth ?? Infinity) - CHAT_MIN_WIDTH;
    return Math.round(Math.max(PANEL_MIN_WIDTH, Math.min(width, PANEL_MAX_WIDTH, available)));
  }

  function startResize(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { x: event.clientX, width: panelWidth };
    setResizing(true);
  }

  function moveResize(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart.current) setPanelWidth(clampWidth(dragStart.current.width + dragStart.current.x - event.clientX));
  }

  function endResize() {
    if (!dragStart.current) return;

    dragStart.current = null;
    setResizing(false);
    saveWidth(panelWidth);
  }

  function handleResizeKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    const next = clampWidth(panelWidth + (event.key === "ArrowLeft" ? RESIZE_KEY_STEP : -RESIZE_KEY_STEP));
    setPanelWidth(next);
    saveWidth(next);
  }

  function resetWidth() {
    const next = clampWidth(PANEL_DEFAULT_WIDTH);
    setPanelWidth(next);
    saveWidth(next);
  }

  const panel = (id: string) => <PlanPanel api={api} id={id} onJoin={startCall} onSchedule={() => setDialog("schedule")} onTab={setTab} room={room} tab={tab} />;

  return (
    <div className={cn("flex h-full min-w-0", resizing && "cursor-col-resize select-none")} ref={rootRef}>
      <section aria-label={`Room with ${room.partner.name}`} className="relative flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-2.5 border-b border-(--line) bg-(--surface) px-3 sm:px-4">
          <Button aria-label="Back to rooms" className="md:hidden" onClick={() => api.select(null)} size="icon-sm" type="button" variant="ghost">
            <ArrowLeft size={18} />
          </Button>
          <RoomAvatar room={room} />
          <span className="grid min-w-0 flex-1">
            <strong className="truncate text-sm font-bold">{room.partner.name}</strong>
            <small className="truncate text-[12.5px] text-(--text-muted)">
              {room.state === "ended"
                ? "Swap ended"
                : `${room.partner.online ? "Online" : "Offline"}${next ? ` · Next: ${new Intl.DateTimeFormat("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(next.when))}` : ""}`}
            </small>
          </span>

          {room.state !== "request" && (
            <div className="flex shrink-0 items-center gap-1">
              {active && (
                <>
                  <Button onClick={() => startCall(next ?? undefined)} size="sm" type="button">
                    <Video size={15} /> <span className="hidden sm:inline">Video call</span>
                  </Button>
                  <Button aria-label="Schedule a session" className="hidden sm:inline-flex" onClick={() => setDialog("schedule")} size="icon-sm" title="Schedule a session" type="button" variant="ghost">
                    <CalendarPlus size={17} />
                  </Button>
                </>
              )}
              <Button aria-label="Leave a review" className="hidden sm:inline-flex" onClick={() => openPanel("Review")} size="icon-sm" title="Leave a review" type="button" variant="ghost">
                <Star size={17} />
              </Button>
              <Button
                aria-expanded={showPanel}
                aria-label={`${showPanel ? "Hide" : "Show"} swap plan, ${percent}% done`}
                className={cn("gap-1.5 px-2", showPanel && "border-(--primary-solid) bg-(--primary-soft)")}
                onClick={() => setPanelOpen(!panelOpen)}
                size="sm"
                title={showPanel ? "Hide swap plan" : "Show swap plan"}
                type="button"
                variant="outline"
              >
                <ProgressRing label="" percent={percent} size={20} />
                <span className="hidden sm:inline">Plan</span>
                <span className="text-xs font-semibold text-(--text-muted) tabular-nums">{percent}%</span>
              </Button>
              <RoomMenu onBlock={askBlock} onEnd={askEnd} onReport={() => setDialog("report")} onReview={() => openPanel("Review")} onSchedule={() => setDialog("schedule")} />
            </div>
          )}
        </header>

        {room.state === "request" ? (
          <RequestScreen onAccept={() => api.acceptRequest(room)} onDecline={askDecline} room={room} />
        ) : (
          <>
            {active && <FocusBar onToggle={(goal) => api.toggleGoal(room, goal)} room={room} />}

            {room.reported && (
              <p className="flex shrink-0 items-center gap-2 border-b border-(--warning-line) bg-(--warning-soft) px-4 py-2 text-[13px] text-(--warning)">
                <Flag className="shrink-0" size={14} /> Your report was sent. An admin may review this chat.
              </p>
            )}

            <Timeline actions={timelineActions} room={room} typing={api.typing} />

            {room.blocked ? (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-(--line) bg-(--surface) px-4 py-3">
                <span className="flex items-center gap-2 text-sm text-(--text-muted)"><Ban size={15} /> You blocked {partner}. Neither of you can send messages.</span>
                <Button onClick={() => api.setRoomField(room.id, { blocked: false })} size="sm" type="button" variant="outline">Unblock</Button>
              </div>
            ) : room.state === "ended" ? (
              <p className="shrink-0 border-t border-(--line) bg-(--surface) px-4 py-3 text-center text-sm text-(--text-muted)">This swap has ended, so the chat is read only.</p>
            ) : (
              <Composer
                aiVisibility={aiVisibility}
                key={composerKey}
                onAssignTask={() => setDialog("task")}
                onSchedule={() => setDialog("schedule")}
                onSend={onSend}
                onToggleAiVisibility={onToggleAiVisibility}
                room={room}
              />
            )}
          </>
        )}

        <AnimatePresence>
          {call && (
            <CallRoom
              onEnd={(minutes) => {
                setFinished({ ...call, minutes });
                setCall(null);
              }}
              room={room}
              topic={call.topic}
            />
          )}
        </AnimatePresence>
      </section>

      {isWide && showPanel && (
        <div
          aria-label="Resize swap plan. Use the left and right arrow keys."
          aria-orientation="vertical"
          aria-valuemax={PANEL_MAX_WIDTH}
          aria-valuemin={PANEL_MIN_WIDTH}
          aria-valuenow={panelWidth}
          className="group relative z-10 -mx-1 w-2 shrink-0 cursor-col-resize touch-none focus-visible:outline-none"
          onDoubleClick={resetWidth}
          onKeyDown={handleResizeKey}
          onPointerCancel={endResize}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={endResize}
          role="separator"
          tabIndex={0}
          title="Drag to resize. Double-click to reset."
        >
          <span className={cn("absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-(--line) transition-[background-color,width] duration-150 group-hover:w-0.5 group-hover:bg-(--primary-solid) group-focus-visible:w-0.5 group-focus-visible:bg-(--primary-solid)", resizing && "w-0.5 bg-(--primary-solid)")} />
          <span className={cn("absolute top-1/2 left-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-(--line-strong) transition-colors duration-150 group-hover:bg-(--primary-solid)", resizing && "bg-(--primary-solid)")} />
        </div>
      )}

      {isWide && room.state !== "request" && (
        <aside
          aria-hidden={!showPanel}
          aria-label="Swap details"
          className={cn("h-full shrink-0 overflow-hidden bg-(--bg) ease-smooth motion-reduce:transition-none", !resizing && "transition-[width] duration-300")}
          inert={!showPanel}
          style={{ width: showPanel ? panelWidth : 0, maxWidth: `calc(100% - ${CHAT_MIN_WIDTH}px)` }}
        >
          <div className="h-full min-w-[300px]" style={{ width: panelWidth }}>{panel("room-panel")}</div>
        </aside>
      )}

      <Drawer label="Swap details" onClose={() => setPanelOpen(false)} open={showPanel && !isWide}>
        {panel("room-drawer")}
      </Drawer>

      <Modal description="Your partner gets it in the chat and can accept or decline." onClose={() => setDialog(null)} open={dialog === "schedule"} title="Schedule a session">
        <ScheduleForm onClose={() => setDialog(null)} onSubmit={(details) => { api.scheduleSession(room, details); setDialog(null); setTab("Sessions"); }} room={room} />
      </Modal>

      <Modal description="Teaching works best with practice. It appears in the chat as a card they can complete." onClose={() => setDialog(null)} open={dialog === "task"} title="Give a practice task">
        <TaskForm onClose={() => setDialog(null)} onSubmit={(title) => { api.assignTask(room, title); setDialog(null); }} room={room} />
      </Modal>

      <Modal description="Reports go to the Skill-Verse admin team." onClose={() => setDialog(null)} open={dialog === "report"} title={`Report ${room.partner.name}`}>
        <ReportForm onClose={() => setDialog(null)} onSubmit={() => { api.setRoomField(room.id, { reported: true }); setDialog(null); }} room={room} />
      </Modal>

      <Modal description="Marking it complete adds it to your history and unlocks your review." onClose={() => setFinished(null)} open={Boolean(finished)} title="Did you finish this session?">
        <div className="flex justify-end gap-2">
          <Button onClick={() => setFinished(null)} type="button" variant="outline">Not yet</Button>
          <Button
            onClick={() => {
              if (finished) api.completeSession(room, finished.sessionId, { topic: finished.topic, when: new Date().toISOString(), minutes: finished.minutes, teacher: finished.teacher });
              setFinished(null);
              openPanel("Review");
            }}
            type="button"
          >
            <CheckCircle2 size={15} /> Mark complete
          </Button>
        </div>
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </div>
  );
}

const VISIBILITY_OPTIONS: { value: AiVisibility; title: string; text: string; icon: typeof Eye }[] = [
  { value: "public", title: "Both of you", text: "Your partner sees your question and the answer.", icon: Eye },
  { value: "private", title: "Only you", text: "Only you see your question and the answer.", icon: EyeOff },
];

export function MessagesView({ initialRoomId }: { initialRoomId?: string }) {
  const api = useSwapRooms();
  const { rooms, selected, selectedId, select } = api;
  const roomsLoaded = Boolean(rooms);

  // Opens the room chosen in global search.
  useEffect(() => {
    if (initialRoomId && roomsLoaded) select(initialRoomId);
  }, [initialRoomId, roomsLoaded, select]);

  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<PanelTab>("Plan");
  const [panelOpen, setPanelOpen] = useState(false);
  const [panelWidth, setPanelWidth] = useState(() => (typeof window === "undefined" ? PANEL_DEFAULT_WIDTH : readSavedWidth()));
  const [aiVisibility, setAiVisibility] = useState<AiVisibility | null>(null);
  const [pending, setPending] = useState<OutgoingMessage | null>(null);
  const [composerKey, setComposerKey] = useState(0);

  const visibleRooms = useMemo(() => {
    const search = query.trim().toLowerCase();

    return (rooms ?? []).filter((room) => !(room.state === "ended" && room.messages.length === 0) && (!search || `${room.partner.name} ${room.youTeach} ${room.youLearn}`.toLowerCase().includes(search)));
  }, [rooms, query]);

  function handleSend(outgoing: OutgoingMessage) {
    if (!selected) return false;

    // The first @AI question asks who should see answers.
    if (!outgoing.isCode && mentionsAi(outgoing.text) && !aiVisibility) {
      setPending(outgoing);
      return false;
    }

    api.send(selected, outgoing, aiVisibility);
    return true;
  }

  function chooseVisibility(choice: AiVisibility) {
    setAiVisibility(choice);

    if (pending && selected) {
      api.send(selected, pending, choice);
      setComposerKey((key) => key + 1);
    }

    setPending(null);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid h-[calc(100svh-4rem)] grid-cols-[minmax(0,1fr)] md:grid-cols-[18.5rem_minmax(0,1fr)]">
        <aside className={cn("min-h-0 min-w-0 flex-col border-(--line) bg-(--surface) md:border-r", selected ? "hidden md:flex" : "flex")}>
          <header className="shrink-0 border-b border-(--line) p-3">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <h1 className="font-heading text-lg font-extrabold">Swap rooms</h1>
              <Badge tone="warning">Sample data</Badge>
            </div>
            <span className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <Input aria-label="Search rooms" className="h-9 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search people or skills" type="search" value={query} />
            </span>
          </header>

          {api.error && <ErrorNote message={api.error} />}
          {api.loading && !rooms && <RowsSkeleton label="Loading rooms" rows={3} />}

          <ul className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-0.5 overflow-x-hidden overflow-y-auto p-2">
            {visibleRooms.map((room) => (
              <RoomListItem active={room.id === selectedId} key={room.id} onSelect={() => { api.select(room.id); setTab("Plan"); }} room={room} />
            ))}
            {rooms && visibleRooms.length === 0 && <li className="p-4 text-center text-[13px] text-(--text-muted)">No rooms found.</li>}
          </ul>
        </aside>

        <div className={cn("min-h-0 min-w-0", selected ? "block" : "hidden md:block")}>
          {selected ? (
            <div className="h-full animate-in duration-200 fade-in" key={selected.id}>
              <Room
                aiVisibility={aiVisibility}
                api={api}
                composerKey={composerKey}
                onSend={handleSend}
                onToggleAiVisibility={() => setAiVisibility((current) => (current === "public" ? "private" : "public"))}
                panelOpen={panelOpen}
                panelWidth={panelWidth}
                room={selected}
                setPanelOpen={setPanelOpen}
                setPanelWidth={setPanelWidth}
                setTab={setTab}
                tab={tab}
              />
            </div>
          ) : (
            <div className="grid h-full place-items-center">
              <EmptyState icon={MessagesSquare} text="Choose a swap room to continue learning." title="No room open" />
            </div>
          )}
        </div>
      </div>

      <Modal description="This is for your @AI questions in swap rooms. You can change it at any time." onClose={() => setPending(null)} open={Boolean(pending)} title="Who should see AI answers?">
        <div className="grid gap-2">
          {VISIBILITY_OPTIONS.map(({ value, title, text, icon: Icon }) => (
            <button className="flex items-center gap-3 rounded-lg border border-(--line-strong) p-3 text-left transition-colors duration-150 hover:border-(--primary-solid) hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-(--primary-solid)" key={value} onClick={() => chooseVisibility(value)} type="button">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={17} /></span>
              <span className="grid">
                <strong className="text-sm font-bold">{title}</strong>
                <small className="text-[13px] text-(--text-muted)">{text}</small>
              </span>
            </button>
          ))}
        </div>
      </Modal>
    </MotionConfig>
  );
}
