"use client";

import {
  Captions,
  CaptionsOff,
  Circle,
  Copy,
  Expand,
  Hand,
  Keyboard,
  LayoutGrid,
  MessageSquare,
  Mic,
  MicOff,
  Minimize,
  MonitorUp,
  MonitorX,
  MoreVertical,
  NotebookPen,
  PenLine,
  PhoneOff,
  Send,
  Settings2,
  Signal,
  SmilePlus,
  Square,
  Target,
  UserRound,
  Users,
  Video,
  VideoOff,
  X,
  type LucideIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CallButton, DeviceSettings, formatClock, LevelBars, VideoTile } from "./call-parts";
import { CallWhiteboard } from "./call-whiteboard";
import { SAMPLE_CAPTIONS, SAMPLE_CHAT, type SampleSession } from "./sample-data";
import type { LocalMedia } from "./use-local-media";

export interface CallSummary {
  durationMs: number;
  goals: { title: string; done: boolean }[];
  notes: string;
}

type Panel = "chat" | "agenda" | "notes" | "people";
type Corner = "tl" | "tr" | "bl" | "br";

const REACTIONS = ["👍", "👏", "❤️", "😂", "🎉", "🤔"];
const PANELS: { id: Panel; label: string; icon: LucideIcon; key: string }[] = [
  { id: "chat", label: "Chat", icon: MessageSquare, key: "C" },
  { id: "agenda", label: "Agenda", icon: Target, key: "A" },
  { id: "notes", label: "Notes", icon: NotebookPen, key: "N" },
  { id: "people", label: "People", icon: Users, key: "P" },
];
const SHORTCUTS = [
  ["M", "Mute or unmute"],
  ["V", "Camera on or off"],
  ["S", "Share your screen"],
  ["H", "Raise or lower your hand"],
  ["W", "Whiteboard"],
  ["C", "Chat"],
  ["A", "Agenda"],
  ["N", "Notes"],
  ["P", "People"],
  ["F", "Full screen"],
  ["?", "These shortcuts"],
  ["Esc", "Close a panel"],
];
const CORNERS: Record<Corner, string> = { tl: "top-3 left-3", tr: "top-3 right-3", bl: "bottom-3 left-3", br: "bottom-3 right-3" };
const SPEAKING_LEVEL = 0.18;
/** The partner is sample data: they join a moment after you. */
const PARTNER_JOINS_AFTER_MS = 2500;

interface ChatLine {
  id: string;
  mine: boolean;
  text: string;
  at: number;
}

const clockTime = (time: number) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(time));

function useClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/** A small menu that opens above a control. */
function Popover({ open, onClose, children, className }: { open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !ref.current?.parentElement?.contains(event.target as Node) && onClose();
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className={cn("absolute bottom-[calc(100%+10px)] z-40 rounded-2xl border border-(--call-line) bg-(--call-surface) p-1.5 shadow-(--shadow-lg)", className)}
          exit={{ opacity: 0, y: 6, scale: 0.97 }}
          initial={{ opacity: 0, y: 6, scale: 0.97 }}
          ref={ref}
          transition={{ duration: 0.14 }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function MenuItem({ icon: Icon, label, onClick, hint, active }: { icon: LucideIcon; label: string; onClick: () => void; hint?: string; active?: boolean }) {
  return (
    <button className={cn("flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors duration-150 hover:bg-(--call-surface-2)", active && "text-(--primary-text)")} onClick={onClick} type="button">
      <Icon size={17} /> <span className="flex-1">{label}</span>
      {hint && <kbd className="rounded bg-(--call-surface-2) px-1.5 text-[11px] text-(--call-muted)">{hint}</kbd>}
    </button>
  );
}

export function CallRoom({ session, media, userName, userInitials, mirror, onMirror, onLeave }: { session: SampleSession; media: LocalMedia; userName: string; userInitials: string; mirror: boolean; onMirror: (value: boolean) => void; onLeave: (summary: CallSummary) => void }) {
  const now = useClock();
  const [joinedAt] = useState(() => Date.now());
  const [partnerHere, setPartnerHere] = useState(false);
  const [partnerSpeaking, setPartnerSpeaking] = useState(false);
  const [partnerHand, setPartnerHand] = useState(false);
  const [layout, setLayout] = useState<"spotlight" | "grid">("spotlight");
  const [selfMain, setSelfMain] = useState(false);
  const [corner, setCorner] = useState<Corner>("br");
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [board, setBoard] = useState(false);
  const [hand, setHand] = useState(false);
  const [floating, setFloating] = useState<{ id: number; emoji: string; left: number }[]>([]);
  const [captions, setCaptions] = useState(false);
  const [captionIndex, setCaptionIndex] = useState(0);
  const [recordingSince, setRecordingSince] = useState<number | null>(null);
  const [menu, setMenu] = useState<"reactions" | "more" | null>(null);
  const [dialog, setDialog] = useState<"settings" | "shortcuts" | "leave" | null>(null);
  const [chat, setChat] = useState<ChatLine[]>(() => SAMPLE_CHAT.map((line) => ({ ...line, at: Date.now() + line.at * 60_000 })));
  const [unread, setUnread] = useState(0);
  const [draft, setDraft] = useState("");
  const [goals, setGoals] = useState(session.goals);
  const [notes, setNotes] = useState(session.note);
  const [fullscreen, setFullscreen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const chatEnd = useRef<HTMLDivElement>(null);
  const panelRef = useRef<Panel | null>(null);
  const partnerFirst = session.partner.name.split(" ")[0];

  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);

  // Sample partner: joins, talks now and then, and sends one message.
  useEffect(() => {
    const join = window.setTimeout(() => {
      setPartnerHere(true);
      toast(`${session.partner.name} joined`, { icon: "👋", position: "top-center" });
    }, PARTNER_JOINS_AFTER_MS);
    const talk = window.setInterval(() => setPartnerSpeaking((value) => (value ? Math.random() > 0.55 : Math.random() > 0.6)), 1800);
    const message = window.setTimeout(() => {
      setChat((current) => [...current, { id: `c-${Date.now()}`, mine: false, text: "Shall we start with the todo app?", at: Date.now() }]);
      if (panelRef.current !== "chat") {
        setUnread((count) => count + 1);
        toast(partnerFirst, { description: "Shall we start with the todo app?", position: "top-center" });
      }
    }, 25_000);
    const raise = window.setTimeout(() => setPartnerHand(true), 45_000);
    return () => {
      window.clearTimeout(join);
      window.clearInterval(talk);
      window.clearTimeout(message);
      window.clearTimeout(raise);
    };
  }, [session.partner.name, partnerFirst]);

  // Captions move on while the partner talks.
  useEffect(() => {
    if (!captions) return;
    const timer = window.setInterval(() => setCaptionIndex((index) => (index + 1) % SAMPLE_CAPTIONS.length), 3500);
    return () => window.clearInterval(timer);
  }, [captions]);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: "end" });
  }, [chat, panel]);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const openPanel = useCallback((next: Panel) => {
    setPanel((current) => (current === next ? null : next));
    if (next === "chat") setUnread(0);
  }, []);

  const toggleShare = useCallback(async () => {
    if (media.screen) {
      media.stopShare();
      return;
    }
    const started = await media.startShare();
    if (started) setBoard(false);
    else toast.error("Screen sharing was cancelled or isn't allowed.", { position: "top-center" });
  }, [media]);

  const react = useCallback((emoji: string) => {
    const id = Date.now() + Math.random();
    setFloating((current) => [...current, { id, emoji, left: 20 + Math.random() * 60 }]);
    window.setTimeout(() => setFloating((current) => current.filter((item) => item.id !== id)), 3200);
    setMenu(null);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  }, []);

  const toggleRecording = useCallback(() => {
    setRecordingSince((current) => {
      if (current) {
        toast("Recording stopped. Recordings are a preview and aren't saved yet.", { position: "top-center" });
        return null;
      }
      toast(`${partnerFirst} sees that this call is being recorded.`, { position: "top-center" });
      return Date.now();
    });
    setMenu(null);
  }, [partnerFirst]);

  // Keyboard shortcuts, except while typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest("input, textarea, select, [contenteditable]") || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "m") media.toggleMic();
      else if (key === "v") void media.toggleCamera();
      else if (key === "s") void toggleShare();
      else if (key === "h") setHand((value) => !value);
      else if (key === "w") setBoard((value) => !value);
      else if (key === "f") toggleFullscreen();
      else if (key === "c") openPanel("chat");
      else if (key === "a") openPanel("agenda");
      else if (key === "n") openPanel("notes");
      else if (key === "p") openPanel("people");
      else if (event.key === "?") setDialog("shortcuts");
      else if (event.key === "Escape") {
        setMenu(null);
        setPanel(null);
      } else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [media, toggleShare, toggleFullscreen, openPanel]);

  function sendChat(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setChat((current) => [...current, { id: `c-${Date.now()}`, mine: true, text, at: Date.now() }]);
    setDraft("");
  }

  // Your small video can be dragged to any corner.
  function dragStart(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ x: event.clientX, y: event.clientY });
  }
  function dragEnd(event: ReactPointerEvent<HTMLDivElement>) {
    const stage = stageRef.current?.getBoundingClientRect();
    if (drag && stage && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) {
      const right = event.clientX > stage.left + stage.width / 2;
      const bottom = event.clientY > stage.top + stage.height / 2;
      setCorner(`${bottom ? "b" : "t"}${right ? "r" : "l"}` as Corner);
    } else if (drag) setSelfMain((value) => !value);
    setDrag(null);
  }

  const elapsed = now - joinedAt;
  const remaining = session.minutes * 60_000 - elapsed;
  // Without a working device, its button shows as off.
  const micLive = media.micOn && Boolean(media.stream?.getAudioTracks().length);
  const speaking = micLive && media.level > SPEAKING_LEVEL;
  const selfVideo = media.camOn && Boolean(media.stream?.getVideoTracks().length);
  const sharing = Boolean(media.screen);
  const goalsDone = goals.filter((goal) => goal.done).length;

  const selfTile = (size: "large" | "small", className?: string) => (
    <VideoTile className={className} handRaised={hand} initials={userInitials} mirrored={mirror} muted={!micLive} name={`${userName} (you)`} showVideo={selfVideo} size={size} speaking={speaking} stream={media.stream} />
  );
  const partnerTile = (size: "large" | "small", className?: string) =>
    partnerHere ? (
      <VideoTile badge={<span title="Connection: good" className="ml-auto"><Signal size={13} /></span>} className={className} handRaised={partnerHand} initials={session.partner.initials} name={session.partner.name} showVideo={false} size={size} speaking={partnerSpeaking} />
    ) : (
      <div className={cn("grid place-items-center rounded-2xl bg-(--call-surface) text-center", className)}>
        <span className="grid justify-items-center gap-3">
          <span className="relative grid size-20 place-items-center rounded-full bg-(--call-surface-2) font-heading text-2xl font-extrabold text-(--call-muted)">
            {session.partner.initials}
            <span className="absolute inset-0 animate-ping rounded-full border border-(--call-line) motion-reduce:hidden" />
          </span>
          <span className="text-sm text-(--call-muted)">Waiting for {partnerFirst} to join</span>
        </span>
      </div>
    );

  return (
    <div className="fixed inset-0 flex flex-col bg-(--call-bg) text-(--call-text)">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 px-3 sm:px-5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold">{session.topic}</p>
          <p className="flex items-center gap-2 text-xs text-(--call-muted)">
            <span className="tabular-nums">{formatClock(elapsed)}</span>
            <span aria-hidden>·</span>
            <span className={cn("tabular-nums", remaining < 5 * 60_000 && "font-semibold text-(--warning)")}>{remaining > 0 ? `${formatClock(remaining)} left` : "Over time"}</span>
          </p>
        </div>
        {recordingSince && (
          <span className="flex items-center gap-1.5 rounded-full bg-(--call-danger) px-2.5 py-1 text-xs font-bold text-(--call-text)">
            <Circle className="animate-pulse fill-current" size={9} /> REC {formatClock(now - recordingSince)}
          </span>
        )}
        <span className="hidden items-center gap-1.5 rounded-full bg-(--call-surface) px-2.5 py-1 text-xs text-(--call-muted) sm:flex" title="Connection quality">
          <Signal className="text-(--success)" size={14} /> Good connection
        </span>
        <span className="hidden text-xs text-(--call-muted) md:inline">{clockTime(now)}</span>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 px-3 pb-3 sm:px-5">
        {/* Stage */}
        <div className="relative min-w-0 flex-1" ref={stageRef}>
          {board ? (
            <div className="grid size-full grid-rows-[minmax(0,1fr)_auto] gap-3">
              <CallWhiteboard onClose={() => setBoard(false)} />
              <div className="flex h-24 gap-3">
                {partnerTile("small", "aspect-video h-full")}
                {selfTile("small", "aspect-video h-full")}
              </div>
            </div>
          ) : sharing ? (
            <div className="grid size-full grid-rows-[minmax(0,1fr)_auto] gap-3">
              <div className="relative overflow-hidden rounded-2xl bg-(--call-surface)">
                <VideoTile className="size-full" contain initials={userInitials} name="Your screen" showVideo stream={media.screen} />
                <div className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-(--call-overlay) py-1.5 pr-1.5 pl-4 text-sm font-semibold backdrop-blur">
                  <MonitorUp size={15} /> You&apos;re presenting
                  <Button onClick={media.stopShare} size="sm" type="button" variant="destructive">Stop</Button>
                </div>
              </div>
              <div className="flex h-24 gap-3">
                {partnerTile("small", "aspect-video h-full")}
                {selfTile("small", "aspect-video h-full")}
              </div>
            </div>
          ) : layout === "grid" ? (
            <div className="grid size-full grid-rows-2 gap-3 md:grid-cols-2 md:grid-rows-1">
              {partnerTile("large", "size-full")}
              {selfTile("large", "size-full")}
            </div>
          ) : (
            <>
              {selfMain ? selfTile("large", "size-full") : partnerTile("large", "size-full")}
              <motion.div
                className={cn("absolute z-10 aspect-video w-36 cursor-grab touch-none overflow-hidden rounded-2xl shadow-(--shadow-lg) transition-[top,left,right,bottom] duration-300 active:cursor-grabbing sm:w-56", CORNERS[corner])}
                layout
                onPointerDown={dragStart}
                onPointerUp={dragEnd}
                title="Drag to move. Click to swap."
              >
                {selfMain ? partnerTile("small", "size-full") : selfTile("small", "size-full")}
              </motion.div>
            </>
          )}

          {/* Floating reactions */}
          <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
            <AnimatePresence>
              {floating.map((item) => (
                <motion.span animate={{ y: -320, opacity: [0, 1, 1, 0], scale: [0.6, 1.2, 1, 1] }} className="absolute bottom-6 text-4xl" initial={{ y: 0, opacity: 0 }} key={item.id} style={{ left: `${item.left}%` }} transition={{ duration: 3, ease: "easeOut" }}>
                  {item.emoji}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>

          {/* Live captions */}
          <AnimatePresence>
            {captions && partnerHere && !board && (
              <motion.div animate={{ opacity: 1, y: 0 }} className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-4" exit={{ opacity: 0, y: 6 }} initial={{ opacity: 0, y: 6 }}>
                <p className="max-w-2xl rounded-xl bg-(--call-overlay) px-4 py-2 text-center text-[15px] leading-relaxed backdrop-blur">
                  <span className="mr-2 font-bold text-(--primary-text)">{partnerFirst}:</span>
                  {SAMPLE_CAPTIONS[captionIndex]}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Side panel */}
        <AnimatePresence initial={false}>
          {panel && (
            <motion.aside
              animate={{ opacity: 1, x: 0 }}
              aria-label={PANELS.find((item) => item.id === panel)?.label}
              className="absolute inset-0 z-30 flex flex-col bg-(--call-surface) sm:relative sm:inset-auto sm:w-[22rem] sm:shrink-0 sm:rounded-2xl"
              exit={{ opacity: 0, x: 24 }}
              initial={{ opacity: 0, x: 24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex shrink-0 items-center gap-1 border-b border-(--call-line) p-2">
                {PANELS.map(({ id, label, icon: Icon }) => (
                  <button aria-pressed={panel === id} className={cn("flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-colors duration-150", panel === id ? "bg-(--call-surface-2) text-(--call-text)" : "text-(--call-muted) hover:text-(--call-text)")} key={id} onClick={() => openPanel(id)} type="button">
                    <Icon size={15} /> <span className="hidden lg:inline">{label}</span>
                  </button>
                ))}
                <button aria-label="Close panel" className="grid size-9 place-items-center rounded-lg text-(--call-muted) hover:bg-(--call-surface-2) hover:text-(--call-text)" onClick={() => setPanel(null)} type="button"><X size={17} /></button>
              </div>

              {panel === "chat" && (
                <>
                  <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
                    <p className="rounded-lg bg-(--call-surface-2) p-2 text-center text-xs text-(--call-muted)">Messages here are also saved in your swap chat.</p>
                    {chat.map((line) => (
                      <div className={cn("flex flex-col", line.mine ? "items-end" : "items-start")} key={line.id}>
                        <span className="mb-0.5 text-[11px] text-(--call-muted)">{line.mine ? "You" : partnerFirst} · {clockTime(line.at)}</span>
                        <p className={cn("max-w-[85%] rounded-2xl px-3 py-1.5 text-sm wrap-anywhere", line.mine ? "rounded-br-sm bg-(--primary-solid) text-(--on-primary)" : "rounded-bl-sm bg-(--call-surface-2)")}>{line.text}</p>
                      </div>
                    ))}
                    <div ref={chatEnd} />
                  </div>
                  <form className="flex shrink-0 gap-2 border-t border-(--call-line) p-2.5" onSubmit={sendChat}>
                    <input aria-label="Message" className="h-10 min-w-0 flex-1 rounded-full border border-(--call-line) bg-(--call-bg) px-4 text-sm outline-none placeholder:text-(--call-muted) focus:border-(--primary-solid)" maxLength={500} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${partnerFirst}`} value={draft} />
                    <button aria-label="Send" className="grid size-10 shrink-0 place-items-center rounded-full bg-(--primary-solid) text-(--on-primary) disabled:opacity-40" disabled={!draft.trim()} type="submit"><Send size={16} /></button>
                  </form>
                </>
              )}

              {panel === "agenda" && (
                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                  <div className="mb-4">
                    <div className="mb-1.5 flex justify-between text-[13px]"><span className="font-semibold">Session progress</span><span className="tabular-nums text-(--call-muted)">{Math.min(100, Math.round((elapsed / (session.minutes * 60_000)) * 100))}%</span></div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-(--call-surface-2)"><span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-1000" style={{ width: `${Math.min(100, (elapsed / (session.minutes * 60_000)) * 100)}%` }} /></div>
                  </div>
                  <p className="mb-2 flex justify-between text-[13px] font-semibold"><span>Goals for today</span><span className="text-(--call-muted) tabular-nums">{goalsDone}/{goals.length}</span></p>
                  {goals.length ? (
                    <ul className="grid gap-1">
                      {goals.map((goal, index) => (
                        <li key={goal.title}>
                          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-sm hover:bg-(--call-surface-2)">
                            <input checked={goal.done} className="size-4 accent-(--primary-solid)" onChange={() => setGoals((current) => current.map((item, at) => (at === index ? { ...item, done: !item.done } : item)))} type="checkbox" />
                            <span className={cn(goal.done && "text-(--call-muted) line-through")}>{goal.title}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-(--call-muted)">No goals set for this session.</p>
                  )}
                </div>
              )}

              {panel === "notes" && (
                <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
                  <textarea aria-label="Session notes" className="min-h-0 flex-1 resize-none rounded-xl border border-(--call-line) bg-(--call-bg) p-3 text-sm leading-relaxed outline-none placeholder:text-(--call-muted) focus:border-(--primary-solid)" onChange={(event) => setNotes(event.target.value)} placeholder="Write down what you learn, links, and what to practise next." value={notes} />
                  <div className="flex gap-2">
                    <Button className="flex-1" disabled={!notes.trim()} onClick={() => { void navigator.clipboard.writeText(notes).then(() => toast.success("Notes copied.")); }} size="sm" type="button" variant="outline"><Copy size={14} /> Copy</Button>
                    <Button className="flex-1" disabled={!notes.trim()} onClick={() => { const url = URL.createObjectURL(new Blob([notes], { type: "text/plain" })); Object.assign(document.createElement("a"), { href: url, download: "session-notes.txt" }).click(); URL.revokeObjectURL(url); }} size="sm" type="button" variant="outline">Download</Button>
                  </div>
                </div>
              )}

              {panel === "people" && (
                <div className="min-h-0 flex-1 overflow-y-auto p-3">
                  <p className="mb-2 px-1 text-xs font-semibold text-(--call-muted)">In this call · {partnerHere ? 2 : 1}</p>
                  {[{ name: `${userName} (you)`, initials: userInitials, muted: !micLive, cam: selfVideo, hand, role: session.youTeach ? "Teaching" : "Learning" }, ...(partnerHere ? [{ name: session.partner.name, initials: session.partner.initials, muted: false, cam: false, hand: partnerHand, role: session.youTeach ? "Learning" : "Teaching" }] : [])].map((person) => (
                    <div className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-(--call-surface-2)" key={person.name}>
                      <span className="grid size-9 place-items-center rounded-full bg-(--primary-soft) text-xs font-bold text-(--on-primary-soft)">{person.initials}</span>
                      <span className="grid min-w-0 flex-1"><strong className="truncate text-sm font-semibold">{person.name}</strong><small className="text-xs text-(--call-muted)">{person.role}</small></span>
                      {person.hand && <Hand className="text-(--warning)" size={15} />}
                      {person.muted ? <MicOff className="text-(--call-danger)" size={15} /> : <Mic className="text-(--call-muted)" size={15} />}
                      {person.cam ? <Video className="text-(--call-muted)" size={15} /> : <VideoOff className="text-(--call-muted)" size={15} />}
                    </div>
                  ))}
                  {partnerHand && (
                    <Button className="mt-2 w-full" onClick={() => setPartnerHand(false)} size="sm" type="button" variant="outline"><Hand size={14} /> Lower {partnerFirst}&apos;s hand</Button>
                  )}
                </div>
              )}
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Controls */}
      <footer className="flex shrink-0 items-center justify-between gap-2 px-3 pb-4 sm:px-5">
        <div className="hidden w-48 lg:block" />

        <div className="flex items-center gap-2 overflow-x-visible sm:gap-3">
          <span className="relative">
            <CallButton icon={micLive ? Mic : MicOff} label={micLive ? "Mute" : "Unmute"} off={!micLive} onClick={media.toggleMic} shortcut="M" />
            {media.micOn && <LevelBars className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 scale-75" level={media.level} />}
          </span>
          <CallButton icon={selfVideo ? Video : VideoOff} label={selfVideo ? "Turn camera off" : "Turn camera on"} off={!selfVideo} onClick={() => (media.stream ? void media.toggleCamera() : media.retry())} shortcut="V" />
          <CallButton active={sharing} className="hidden sm:grid" icon={sharing ? MonitorX : MonitorUp} label={sharing ? "Stop presenting" : "Share your screen"} onClick={() => void toggleShare()} shortcut="S" />
          <CallButton active={hand} className="hidden sm:grid" icon={Hand} label={hand ? "Lower your hand" : "Raise your hand"} onClick={() => setHand((value) => !value)} shortcut="H" />
          <span className="relative hidden sm:block">
            <CallButton active={menu === "reactions"} icon={SmilePlus} label="Send a reaction" onClick={() => setMenu(menu === "reactions" ? null : "reactions")} />
            <Popover className="left-1/2 flex -translate-x-1/2 gap-1" onClose={() => setMenu(null)} open={menu === "reactions"}>
              {REACTIONS.map((emoji) => (
                <button aria-label={`React ${emoji}`} className="grid size-11 place-items-center rounded-xl text-2xl transition duration-150 hover:scale-110 hover:bg-(--call-surface-2)" key={emoji} onClick={() => react(emoji)} type="button">{emoji}</button>
              ))}
            </Popover>
          </span>
          <CallButton active={board} className="hidden md:grid" icon={PenLine} label={board ? "Close the whiteboard" : "Open the whiteboard"} onClick={() => setBoard((value) => !value)} shortcut="W" />
          <span className="relative">
            <CallButton active={menu === "more"} icon={MoreVertical} label="More options" onClick={() => setMenu(menu === "more" ? null : "more")} />
            <Popover className="max-sm:fixed max-sm:inset-x-3 max-sm:bottom-24 sm:left-1/2 sm:w-64 sm:-translate-x-1/2" onClose={() => setMenu(null)} open={menu === "more"}>
              <div className="sm:hidden">
                <MenuItem icon={sharing ? MonitorX : MonitorUp} label={sharing ? "Stop presenting" : "Share your screen"} onClick={() => { setMenu(null); void toggleShare(); }} />
                <MenuItem active={hand} icon={Hand} label={hand ? "Lower your hand" : "Raise your hand"} onClick={() => { setHand((value) => !value); setMenu(null); }} />
                <MenuItem icon={SmilePlus} label="Send 👍" onClick={() => react("👍")} />
              </div>
              <div className="md:hidden"><MenuItem active={board} icon={PenLine} label="Whiteboard" onClick={() => { setBoard((value) => !value); setMenu(null); }} /></div>
              <MenuItem active={layout === "grid"} hint="" icon={LayoutGrid} label={layout === "grid" ? "Speaker view" : "Side by side"} onClick={() => { setLayout(layout === "grid" ? "spotlight" : "grid"); setMenu(null); }} />
              <MenuItem active={captions} icon={captions ? CaptionsOff : Captions} label={captions ? "Turn off captions" : "Turn on captions"} onClick={() => { setCaptions((value) => !value); setMenu(null); }} />
              <MenuItem active={Boolean(recordingSince)} icon={recordingSince ? Square : Circle} label={recordingSince ? "Stop recording" : "Record (preview)"} onClick={toggleRecording} />
              <MenuItem hint="F" icon={fullscreen ? Minimize : Expand} label={fullscreen ? "Exit full screen" : "Full screen"} onClick={() => { toggleFullscreen(); setMenu(null); }} />
              <div className="my-1 h-px bg-(--call-line)" />
              <MenuItem icon={Settings2} label="Camera and sound" onClick={() => { setDialog("settings"); setMenu(null); }} />
              <MenuItem hint="?" icon={Keyboard} label="Keyboard shortcuts" onClick={() => { setDialog("shortcuts"); setMenu(null); }} />
            </Popover>
          </span>
          <CallButton danger icon={PhoneOff} label="Leave the call" onClick={() => setDialog("leave")} />
        </div>

        <div className="flex w-48 justify-end gap-1.5 max-lg:w-auto">
          {PANELS.map(({ id, label, icon, key }) => (
            <span className={cn("relative", id !== "chat" && "hidden lg:block")} key={id}>
              <CallButton active={panel === id} className={cn("size-10!", panel !== id && "bg-transparent hover:bg-(--call-surface-2)")} icon={icon} label={label} onClick={() => openPanel(id)} shortcut={key} />
              {id === "chat" && unread > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-4.5 place-items-center rounded-full bg-(--primary-solid) text-[10px] font-bold text-(--on-primary)">{unread}</span>}
            </span>
          ))}
          <span className="lg:hidden"><CallButton active={panel === "people"} className={cn("size-10!", panel !== "people" && "bg-transparent")} icon={UserRound} label="People" onClick={() => openPanel("people")} /></span>
        </div>
      </footer>

      <Modal description="Changes apply straight away." onClose={() => setDialog(null)} open={dialog === "settings"} title="Camera and sound">
        <DeviceSettings media={media} mirror={mirror} onMirror={onMirror} />
      </Modal>

      <Modal onClose={() => setDialog(null)} open={dialog === "shortcuts"} title="Keyboard shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          {SHORTCUTS.map(([key, text]) => (
            <div className="contents" key={key}>
              <dt><kbd className="inline-grid min-w-8 place-items-center rounded-md border border-(--line) bg-(--surface-2) px-1.5 py-0.5 font-mono text-xs font-semibold">{key}</kbd></dt>
              <dd className="text-(--text-muted)">{text}</dd>
            </div>
          ))}
        </dl>
      </Modal>

      <Modal description={`You've been in the call for ${formatClock(elapsed)}.`} onClose={() => setDialog(null)} open={dialog === "leave"} title="Leave the call?">
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => setDialog(null)} type="button" variant="outline">Stay</Button>
          <Button
            onClick={() => {
              setDialog(null);
              if (document.fullscreenElement) void document.exitFullscreen();
              onLeave({ durationMs: elapsed, goals, notes });
            }}
            type="button"
            variant="destructive"
          >
            <PhoneOff size={15} /> Leave call
          </Button>
        </div>
      </Modal>
    </div>
  );
}
