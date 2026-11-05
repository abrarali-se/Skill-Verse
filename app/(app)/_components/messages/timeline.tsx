"use client";

import { ArrowDown, CalendarClock, Check, CheckCheck, CircleCheck, ClipboardCheck, Copy, EyeOff, ListPlus, Pin, Video } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AiAvatar, RoomAvatar } from "./room-parts";
import { dayLabel, formatTime, formatWhen, type MessageStatus, type RoomMessage, type SwapRoom, type SwapSession } from "./sample-data";

const TOKENS = /(https?:\/\/[^\s]+|@ai\b)/gi;
const GROUP_WITHIN_MS = 5 * 60 * 1000;
const AWAY_FROM_LATEST_PX = 240;

/** Turns web addresses into safe links, and highlights @AI. */
function renderText(text: string): ReactNode[] {
  return text.split(TOKENS).map((part, index) => {
    if (/^https?:\/\//i.test(part)) {
      return (
        <a className="font-medium break-all text-(--primary-text) underline underline-offset-2" href={part} key={index} rel="noopener noreferrer nofollow" target="_blank">
          {part}
        </a>
      );
    }

    if (/^@ai$/i.test(part)) {
      return <strong className="font-bold text-(--primary-text)" key={index}>{part}</strong>;
    }

    return part;
  });
}

const STATUS_LABELS: Record<MessageStatus, string> = { sent: "Sent", delivered: "Delivered", seen: "Seen" };

function StatusTick({ status }: { status: MessageStatus }) {
  return (
    <span aria-label={STATUS_LABELS[status]} className="inline-flex items-center" title={STATUS_LABELS[status]}>
      {status === "sent" ? <Check size={14} /> : <CheckCheck className={status === "seen" ? "text-(--primary-text)" : undefined} size={14} />}
    </span>
  );
}

function CodeBlock({ source }: { source: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      toast.success("Code copied.");
    } catch {
      toast.error("Your browser blocked copying.");
    }
  }

  return (
    <div className="mt-1 max-w-2xl overflow-hidden rounded-lg border border-(--line) bg-(--surface-2)">
      <div className="flex items-center justify-between border-b border-(--line) px-3 py-1">
        <span className="text-xs font-semibold text-(--text-muted)">Code</span>
        <Button aria-label="Copy code" onClick={() => void copy()} size="icon-xs" type="button" variant="ghost">
          <Copy size={13} />
        </Button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed"><code>{source}</code></pre>
    </div>
  );
}

export interface TimelineActions {
  onToggleTask: (taskId: string) => void;
  onRespondSession: (session: SwapSession, accept: boolean) => void;
  onJoinSession: (session: SwapSession) => void;
  onTogglePin: (messageId: string) => void;
  onAddToPlan: (message: RoomMessage) => void;
}

function TaskCard({ room, message, actions }: { room: SwapRoom; message: RoomMessage; actions: TimelineActions }) {
  const task = room.tasks.find((item) => item.id === message.taskId);
  if (!task) return null;

  const forMe = task.assignedBy === "them";

  return (
    <div className="mt-1 flex max-w-xl items-center gap-3 rounded-lg border border-(--line) bg-(--surface) p-3 shadow-(--shadow-sm)">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", task.done ? "bg-(--success-soft) text-(--success)" : "bg-(--primary-soft) text-(--on-primary-soft)")}>
        {task.done ? <CircleCheck size={17} /> : <ClipboardCheck size={17} />}
      </span>
      <span className="grid min-w-0 flex-1">
        <small className="text-xs font-semibold text-(--text-subtle)">{forMe ? "Practice task for you" : `Practice task for ${room.partner.name.split(" ")[0]}`}</small>
        <strong className={cn("text-sm font-semibold", task.done && "text-(--text-muted) line-through")}>{task.title}</strong>
      </span>
      {forMe ? (
        <Button onClick={() => actions.onToggleTask(task.id)} size="sm" type="button" variant={task.done ? "ghost" : "default"}>
          {task.done ? "Undo" : "Mark done"}
        </Button>
      ) : (
        <Badge tone={task.done ? "success" : "neutral"}>{task.done ? "Done" : "Waiting"}</Badge>
      )}
    </div>
  );
}

function SessionCard({ room, message, actions }: { room: SwapRoom; message: RoomMessage; actions: TimelineActions }) {
  const session = room.sessions.find((item) => item.id === message.sessionId);
  if (!session) return null;

  const needsMyAnswer = session.status === "proposed" && session.proposedBy === "them";
  const tones = { proposed: "warning", confirmed: "success", completed: "neutral", declined: "danger" } as const;
  const labels = { proposed: "Waiting for reply", confirmed: "Confirmed", completed: "Completed", declined: "Declined" };

  return (
    <div className="mt-1 max-w-xl rounded-lg border border-(--line) bg-(--surface) p-3 shadow-(--shadow-sm)">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
          <CalendarClock size={17} />
        </span>
        <span className="grid min-w-0 flex-1">
          <strong className="text-sm font-semibold">{session.topic}</strong>
          <small className="text-[13px] text-(--text-muted)">
            {formatWhen(session.when)} · {session.minutes} min
          </small>
          <small className="text-xs text-(--text-subtle)">{session.teacher === "me" ? "You teach" : `${room.partner.name.split(" ")[0]} teaches`}</small>
        </span>
        {!needsMyAnswer && <Badge tone={tones[session.status]}>{labels[session.status]}</Badge>}
      </div>
      {needsMyAnswer && (
        <div className="mt-3 flex justify-end gap-2">
          <Button onClick={() => actions.onRespondSession(session, false)} size="sm" type="button" variant="outline">Decline</Button>
          <Button onClick={() => actions.onRespondSession(session, true)} size="sm" type="button">Accept</Button>
        </div>
      )}
      {session.status === "confirmed" && (
        <div className="mt-3 flex justify-end">
          <Button onClick={() => actions.onJoinSession(session)} size="sm" type="button" variant="outline">
            <Video size={14} /> Join call
          </Button>
        </div>
      )}
    </div>
  );
}

function MessageRow({ room, message, grouped, actions }: { room: SwapRoom; message: RoomMessage; grouped: boolean; actions: TimelineActions }) {
  if (message.kind === "event") {
    return (
      <div className="my-1 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-(--text-subtle)">
        <CircleCheck className="shrink-0 text-(--primary-text)" size={13} />
        {message.text}
      </div>
    );
  }

  const ai = message.sender === "ai";
  const mine = message.sender === "me";
  const canAct = (message.kind === "text" || message.kind === "code") && !ai;

  return (
    <div className={cn("group relative flex gap-2.5 px-1 py-0.5", mine && "flex-row-reverse")}>
      {!mine && <div className="w-8 shrink-0">{!grouped && (ai ? <AiAvatar /> : <RoomAvatar room={room} />)}</div>}

      <div className={cn("flex max-w-[min(42rem,85%)] min-w-0 flex-col", mine ? "items-end" : "items-start", (message.kind === "code" || message.kind === "task" || message.kind === "session") && "w-full")}>
        {!grouped && !mine && (
          <p className="mb-0.5 flex flex-wrap items-center gap-x-2 text-[13px]">
            <strong className="font-bold">{ai ? "AI Tutor" : room.partner.name}</strong>
            {ai && <span className="rounded border border-(--primary-soft-line) px-1 py-px text-[10px] leading-none font-bold text-(--primary-text)">AI</span>}
          </p>
        )}

        {message.imageUrl && (
          <span className="relative mb-1 block aspect-video w-[min(22rem,60vw)] overflow-hidden rounded-xl border border-(--line)">
            <Image alt={message.text || "Shared image"} className="object-cover" fill sizes="352px" src={message.imageUrl} unoptimized />
          </span>
        )}

        {message.kind === "text" && message.text && (
          <p
            className={cn(
              "rounded-2xl px-3.5 py-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap",
              mine && "rounded-br-sm bg-(--primary-soft) text-(--text)",
              message.sender === "them" && "rounded-bl-sm border border-(--line) bg-(--surface)",
              ai && "rounded-bl-sm border border-(--primary-soft-line) bg-(--surface-2)",
            )}
          >
            {renderText(message.text)}
          </p>
        )}
        {message.kind === "code" && <div className="w-full"><CodeBlock source={message.text} /></div>}
        {message.kind === "task" && <div className="w-full max-w-xl"><TaskCard actions={actions} message={message} room={room} /></div>}
        {message.kind === "session" && <div className="w-full max-w-xl"><SessionCard actions={actions} message={message} room={room} /></div>}

        <span className="mt-0.5 flex items-center gap-1.5 px-1 text-[11.5px] text-(--text-subtle)">
          {message.visibility === "private" && <span className="inline-flex items-center gap-1 font-medium"><EyeOff size={12} /> Only you</span>}
          {message.pinned && <span className="inline-flex items-center gap-1 font-medium"><Pin size={11} /> Saved</span>}
          {formatTime(message.createdAt)}
          {mine && message.status && message.visibility !== "private" && <StatusTick status={message.status} />}
        </span>
      </div>

      {canAct && (
        <div className="hidden shrink-0 items-center gap-0.5 self-center group-focus-within:flex group-hover:flex">
          <Button aria-label={message.pinned ? "Remove from library" : "Save to library"} onClick={() => actions.onTogglePin(message.id)} size="icon-xs" title={message.pinned ? "Remove from library" : "Save to library"} type="button" variant="ghost">
            <Pin size={13} />
          </Button>
          <Button aria-label="Add to plan as a goal" onClick={() => actions.onAddToPlan(message)} size="icon-xs" title="Add to plan as a goal" type="button" variant="ghost">
            <ListPlus size={13} />
          </Button>
        </div>
      )}
    </div>
  );
}

function TypingRow({ room, ai }: { room: SwapRoom; ai: boolean }) {
  return (
    <div className="flex animate-in items-center gap-3 px-2 py-1 duration-200 fade-in" role="status">
      <div className="w-8 shrink-0">{ai ? <AiAvatar /> : <RoomAvatar room={room} />}</div>
      <span className="flex items-center gap-2 text-[13px] text-(--text-muted)">
        {ai ? "AI Tutor is answering" : `${room.partner.name.split(" ")[0]} is typing`}
        <span className="flex gap-1">
          {[0, 150, 300].map((delay) => (
            <span className="size-1 animate-pulse rounded-full bg-(--text-muted)" key={delay} style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
      </span>
    </div>
  );
}

export function Timeline({ room, typing, actions }: { room: SwapRoom; typing: "partner" | "ai" | null; actions: TimelineActions }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const [away, setAway] = useState(false);
  const lastSender = room.messages.at(-1)?.sender;

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (scroller) setAway(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > AWAY_FROM_LATEST_PX);
  }

  const jumpToLatest = () => endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });

  // New messages don't pull you down while you're reading older ones, unless you sent them.
  useEffect(() => {
    if (firstRender.current) {
      endRef.current?.scrollIntoView({ block: "end", behavior: "auto" });
      firstRender.current = false;
      return;
    }

    if (!away || lastSender === "me") endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
    // Runs when something new arrives, not when scrolling changes "away".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.messages.length, typing]);

  return (
    <div className="relative min-h-0 flex-1">
      <div aria-label="Messages" className="h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-4 sm:px-4" onScroll={handleScroll} ref={scrollerRef} role="log">
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
          <AnimatePresence initial={false}>
            {room.messages.map((message, index) => {
              const previous = room.messages[index - 1];
              const showDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
              const grouped =
                !showDay &&
                previous.sender === message.sender &&
                previous.kind !== "event" &&
                new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < GROUP_WITHIN_MS;

              return (
                <motion.li animate={{ opacity: 1, y: 0 }} className={cn(!grouped && "mt-2")} initial={{ opacity: 0, y: 8 }} key={message.id} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                  {showDay && (
                    <div className="my-3 flex items-center gap-3 text-[11.5px] font-medium text-(--text-subtle)">
                      <span className="h-px flex-1 bg-(--line)" />
                      {dayLabel(message.createdAt)}
                      <span className="h-px flex-1 bg-(--line)" />
                    </div>
                  )}
                  <MessageRow actions={actions} grouped={grouped} message={message} room={room} />
                </motion.li>
              );
            })}
          </AnimatePresence>
          {typing && <li><TypingRow ai={typing === "ai"} room={room} /></li>}
        </ul>
        <div ref={endRef} />
      </div>

      <AnimatePresence>
        {away && (
          <motion.button
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-(--line) bg-(--surface) px-3 py-1.5 text-xs font-semibold shadow-(--shadow-md) transition-colors duration-150 hover:bg-(--surface-2)"
            exit={{ opacity: 0, y: 6 }}
            initial={{ opacity: 0, y: 6 }}
            onClick={jumpToLatest}
            transition={{ duration: 0.16 }}
            type="button"
          >
            <ArrowDown size={13} /> Latest messages
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
