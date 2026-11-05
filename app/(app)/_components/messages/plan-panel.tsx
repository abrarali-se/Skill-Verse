"use client";

import { CalendarClock, CalendarPlus, Check, CheckCircle2, ChevronDown, ClipboardCheck, Clock3, ExternalLink, FileCode2, GraduationCap, History, Image as ImageIcon, Link2, Lock, Pin, Plus, Scale, Sparkles, Star, StickyNote, Trash2, Video, X, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Badge, SegmentedTabs } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ProgressRing } from "./room-parts";
import { formatWhen, roomProgress, type Goal, type SwapRoom, type SwapSession } from "./sample-data";
import type { SwapRoomsApi } from "./use-swap-rooms";

export const PANEL_TABS = ["Plan", "Sessions", "Library", "Review"] as const;
export type PanelTab = (typeof PANEL_TABS)[number];

const firstName = (room: SwapRoom) => room.partner.name.split(" ")[0];

/** One clearly separated block of the panel, which can be folded away. */
function Section({ icon: Icon, title, subtitle, meta, defaultOpen = true, children }: { icon: LucideIcon; title: string; subtitle?: string; meta?: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)">
      <button aria-expanded={open} className="flex w-full items-center gap-2.5 p-3 text-left transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)" onClick={() => setOpen((value) => !value)} type="button">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={15} /></span>
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-[13.5px] font-bold">{title}</strong>
          {subtitle && <small className="truncate text-xs text-(--text-muted)">{subtitle}</small>}
        </span>
        {meta && <span className="shrink-0 rounded-md bg-(--surface-3) px-1.5 py-0.5 text-[11.5px] font-semibold text-(--text-muted) tabular-nums">{meta}</span>}
        <ChevronDown className={cn("shrink-0 text-(--text-subtle) transition-transform duration-200", open && "rotate-180")} size={15} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>
            <div className="border-t border-(--line) p-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function GoalItem({ room, goal, api, upNext }: { room: SwapRoom; goal: Goal; api: SwapRoomsApi; upNext: boolean }) {
  return (
    <li className="group flex items-start gap-1">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 rounded-md p-1.5 transition-colors duration-150 hover:bg-(--surface-2)">
        <input checked={goal.done} className="peer sr-only" onChange={() => api.toggleGoal(room, goal)} type="checkbox" />
        <span className={cn("mt-px grid size-4.5 shrink-0 place-items-center rounded border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-(--primary-solid)", goal.done ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong)")}>
          {goal.done && <Check size={12} strokeWidth={3.5} />}
        </span>
        <span className={cn("min-w-0 text-[13px] leading-snug", goal.done ? "text-(--text-subtle) line-through" : "font-medium")}>
          {goal.title}
          {upNext && <span className="ml-1.5 inline-block rounded bg-(--primary-soft) px-1 py-px text-[10.5px] font-bold text-(--on-primary-soft)">Up next</span>}
        </span>
      </label>
      <Button aria-label={`Remove ${goal.title}`} className="opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100" onClick={() => api.removeGoal(room.id, goal.id)} size="icon-xs" type="button" variant="ghost">
        <Trash2 size={13} />
      </Button>
    </li>
  );
}

function GoalSection({ room, teacher, api }: { room: SwapRoom; teacher: Goal["teacher"]; api: SwapRoomsApi }) {
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const goals = room.goals.filter((goal) => goal.teacher === teacher);
  const open = goals.filter((goal) => !goal.done);
  const done = goals.filter((goal) => goal.done);
  const skill = teacher === "me" ? room.youTeach : room.youLearn;

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    api.addGoal(room.id, teacher, title.trim());
    setTitle("");
    setAdding(false);
  }

  return (
    <Section
      icon={teacher === "me" ? Sparkles : GraduationCap}
      meta={`${done.length}/${goals.length}`}
      subtitle={skill}
      title={teacher === "me" ? `You teach ${firstName(room)}` : `${firstName(room)} teaches you`}
    >
      <div className="h-1 overflow-hidden rounded-full bg-(--surface-3)">
        <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${goals.length ? (done.length / goals.length) * 100 : 0}%` }} />
      </div>

      {open.length > 0 && (
        <ul className="mt-2 grid gap-0.5">
          {open.map((goal, index) => <GoalItem api={api} goal={goal} key={goal.id} room={room} upNext={index === 0} />)}
        </ul>
      )}

      {goals.length > 0 && open.length === 0 && (
        <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-(--primary-text)"><CheckCircle2 size={14} /> All goals done</p>
      )}

      {done.length > 0 && (
        <div className="mt-1.5">
          <button aria-expanded={showDone} className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" onClick={() => setShowDone((value) => !value)} type="button">
            <ChevronDown className={cn("transition-transform duration-200", showDone && "rotate-180")} size={13} />
            {done.length} completed
          </button>
          {showDone && (
            <ul className="grid animate-in gap-0.5 duration-200 fade-in">
              {done.map((goal) => <GoalItem api={api} goal={goal} key={goal.id} room={room} upNext={false} />)}
            </ul>
          )}
        </div>
      )}

      {goals.length === 0 && (
        <Button className="mt-2 w-full" onClick={() => api.suggestGoals(room, teacher)} size="sm" type="button" variant="outline">
          <Sparkles size={14} /> Suggest goals with AI
        </Button>
      )}

      <div className="mt-2 border-t border-(--line) pt-2">
        {adding ? (
          <form className="flex animate-in items-center gap-1 duration-150 fade-in" onSubmit={handleAdd}>
            <Input aria-label={`Add a ${skill} goal`} autoFocus className="h-8 text-[13px]" maxLength={100} onChange={(event) => setTitle(event.target.value)} placeholder="What should be covered?" value={title} />
            <Button aria-label="Save goal" disabled={!title.trim()} size="icon-sm" type="submit"><Check size={15} /></Button>
            <Button aria-label="Cancel" onClick={() => { setAdding(false); setTitle(""); }} size="icon-sm" type="button" variant="ghost"><X size={15} /></Button>
          </form>
        ) : (
          <button className="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-[13px] font-semibold text-(--primary-text) hover:underline" onClick={() => setAdding(true)} type="button">
            <Plus size={14} /> Add a goal
          </button>
        )}
      </div>
    </Section>
  );
}

const formatMinutes = (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`);

function BalanceSection({ room }: { room: SwapRoom }) {
  const total = (teacher: Goal["teacher"]) => room.sessions.filter((session) => session.status === "completed" && session.teacher === teacher).reduce((sum, session) => sum + session.minutes, 0);
  const taught = total("me");
  const learned = total("them");
  const all = taught + learned;

  return (
    <Section defaultOpen={false} icon={Scale} meta={all ? formatMinutes(all) : undefined} subtitle="Time you each give and get" title="Swap balance">
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-(--surface-3)">
        {all > 0 && (
          <>
            <span className="bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${(taught / all) * 100}%` }} />
            <span className="flex-1 bg-(--text-subtle)" />
          </>
        )}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 text-center">
        <span className="rounded-lg bg-(--surface-2) p-2"><strong className="block text-sm font-bold">{formatMinutes(taught)}</strong><small className="text-xs text-(--text-muted)">You taught</small></span>
        <span className="rounded-lg bg-(--surface-2) p-2"><strong className="block text-sm font-bold">{formatMinutes(learned)}</strong><small className="text-xs text-(--text-muted)">You learned</small></span>
      </div>
    </Section>
  );
}

function TasksSection({ room, api }: { room: SwapRoom; api: SwapRoomsApi }) {
  const open = room.tasks.filter((task) => !task.done);
  const forMe = open.filter((task) => task.assignedBy === "them");
  const forPartner = open.filter((task) => task.assignedBy === "me");

  if (room.tasks.length === 0) return null;

  return (
    <Section defaultOpen={open.length > 0} icon={ClipboardCheck} meta={`${open.length} open`} subtitle="Practice between sessions" title="Practice tasks">
      {open.length === 0 && <p className="text-[13px] text-(--text-muted)">All practice tasks are done.</p>}
      <div className="grid gap-3">
        {forMe.length > 0 && (
          <div>
            <h4 className="mb-1 text-xs font-semibold text-(--text-subtle)">For you</h4>
            <ul className="grid gap-1">
              {forMe.map((task) => (
                <li className="flex items-center justify-between gap-2 rounded-md bg-(--surface-2) px-2.5 py-2 text-[13px]" key={task.id}>
                  <span className="min-w-0">{task.title}</span>
                  <Button onClick={() => api.toggleTask(room.id, task.id)} size="xs" type="button" variant="outline">Done</Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {forPartner.length > 0 && (
          <div>
            <h4 className="mb-1 text-xs font-semibold text-(--text-subtle)">For {firstName(room)}</h4>
            <ul className="grid gap-1">
              {forPartner.map((task) => (
                <li className="flex items-center justify-between gap-2 rounded-md bg-(--surface-2) px-2.5 py-2 text-[13px]" key={task.id}>
                  <span className="min-w-0">{task.title}</span>
                  <Badge>Waiting</Badge>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Section>
  );
}

function PlanTab({ room, api }: { room: SwapRoom; api: SwapRoomsApi }) {
  const { done, total, percent } = roomProgress(room);

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3.5 rounded-xl border border-(--line) bg-(--surface) p-3 shadow-(--shadow-sm)">
        <ProgressRing percent={percent} size={58} />
        <span className="grid min-w-0">
          <strong className="text-sm font-bold">{total === 0 ? "No goals yet" : percent === 100 ? "Plan complete" : "Overall progress"}</strong>
          <small className="text-[13px] text-(--text-muted)">{total === 0 ? "Agree on what you'll cover." : `${done} of ${total} goals done`}</small>
        </span>
      </div>

      <GoalSection api={api} room={room} teacher="me" />
      <GoalSection api={api} room={room} teacher="them" />
      <TasksSection api={api} room={room} />
      <BalanceSection room={room} />
    </div>
  );
}

function SessionRow({ session, room, onJoin, api }: { session: SwapSession; room: SwapRoom; onJoin: (session: SwapSession) => void; api: SwapRoomsApi }) {
  return (
    <li className="rounded-lg bg-(--surface-2) p-2.5">
      <div className="flex items-start justify-between gap-2">
        <strong className="min-w-0 text-[13px] font-semibold">{session.topic}</strong>
        {session.status === "proposed" && <Badge tone="warning">Proposed</Badge>}
        {session.status === "completed" && <Badge tone="success">Done</Badge>}
        {session.status === "declined" && <Badge tone="danger">Declined</Badge>}
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-(--text-muted)"><Clock3 size={12} /> {formatWhen(session.when)} · {session.minutes} min</p>
      <p className="mt-0.5 text-xs text-(--text-subtle)">{session.teacher === "me" ? "You teach" : `${firstName(room)} teaches`}</p>

      {session.status === "proposed" && session.proposedBy === "them" && (
        <div className="mt-2 flex gap-1.5">
          <Button onClick={() => api.respondToSession(room.id, session, true)} size="xs" type="button">Accept</Button>
          <Button onClick={() => api.respondToSession(room.id, session, false)} size="xs" type="button" variant="outline">Decline</Button>
        </div>
      )}
      {session.status === "confirmed" && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Button onClick={() => onJoin(session)} size="xs" type="button"><Video size={13} /> Join call</Button>
          <Button onClick={() => api.completeSession(room, session.id, session)} size="xs" type="button" variant="outline"><CheckCircle2 size={13} /> Mark complete</Button>
        </div>
      )}
    </li>
  );
}

function SessionsTab({ room, api, onJoin, onSchedule }: { room: SwapRoom; api: SwapRoomsApi; onJoin: (session: SwapSession) => void; onSchedule: () => void }) {
  const confirmed = room.sessions.filter((session) => session.status === "confirmed").sort((a, b) => a.when.localeCompare(b.when));
  const proposed = room.sessions.filter((session) => session.status === "proposed").sort((a, b) => a.when.localeCompare(b.when));
  const past = room.sessions.filter((session) => session.status === "completed" || session.status === "declined").sort((a, b) => b.when.localeCompare(a.when));

  return (
    <div className="grid gap-3">
      <Button className="w-full" disabled={room.state !== "active" || room.blocked} onClick={onSchedule} type="button">
        <CalendarPlus size={15} /> Schedule a session
      </Button>

      <Section icon={CalendarClock} meta={String(confirmed.length)} title="Upcoming">
        {confirmed.length ? (
          <ul className="grid gap-2">{confirmed.map((session) => <SessionRow api={api} key={session.id} onJoin={onJoin} room={room} session={session} />)}</ul>
        ) : (
          <p className="text-[13px] text-(--text-muted)">Nothing confirmed yet.</p>
        )}
      </Section>

      {proposed.length > 0 && (
        <Section icon={Clock3} meta={String(proposed.length)} title="Waiting for a reply">
          <ul className="grid gap-2">{proposed.map((session) => <SessionRow api={api} key={session.id} onJoin={onJoin} room={room} session={session} />)}</ul>
        </Section>
      )}

      {past.length > 0 && (
        <Section defaultOpen={false} icon={History} meta={String(past.length)} title="Past sessions">
          <ul className="grid gap-2">{past.map((session) => <SessionRow api={api} key={session.id} onJoin={onJoin} room={room} session={session} />)}</ul>
        </Section>
      )}
    </div>
  );
}

function LibraryItem({ icon: Icon, title, meta, href }: { icon: LucideIcon; title: string; meta: string; href?: string }) {
  const content = (
    <>
      <Icon className="shrink-0 text-(--text-subtle)" size={15} />
      <span className="grid min-w-0 flex-1">
        <span className="truncate text-[13px] font-medium">{title}</span>
        <small className="text-xs text-(--text-subtle)">{meta}</small>
      </span>
      {href && <ExternalLink className="shrink-0 text-(--text-subtle)" size={13} />}
    </>
  );
  const className = "flex items-center gap-2.5 rounded-md p-1.5 transition-colors duration-150 hover:bg-(--surface-2)";

  return <li>{href ? <a className={className} href={href} rel="noopener noreferrer nofollow" target="_blank">{content}</a> : <div className={className}>{content}</div>}</li>;
}

function LibraryTab({ room }: { room: SwapRoom }) {
  const links = [...new Set(room.messages.flatMap((message) => (message.kind === "text" ? message.text.match(/https?:\/\/[^\s]+/gi) ?? [] : [])))];
  const code = room.messages.filter((message) => message.kind === "code");
  const images = room.messages.filter((message) => message.imageUrl);
  const pinned = room.messages.filter((message) => message.pinned && message.kind === "text" && !message.text.match(/https?:\/\//i));
  const author = (sender: string) => (sender === "me" ? "You" : room.partner.name);

  if (!links.length && !code.length && !images.length && !pinned.length) {
    return (
      <div className="rounded-xl border border-(--line) bg-(--surface) p-4 text-[13px] text-(--text-muted)">
        <Pin className="mb-2 text-(--text-subtle)" size={16} />
        Links, code and images you share collect here automatically. Hover over a message to save it too.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {pinned.length > 0 && <Section icon={StickyNote} meta={String(pinned.length)} title="Saved notes"><ul>{pinned.map((message) => <LibraryItem icon={StickyNote} key={message.id} meta={author(message.sender)} title={message.text} />)}</ul></Section>}
      {links.length > 0 && <Section icon={Link2} meta={String(links.length)} title="Links"><ul>{links.map((link) => <LibraryItem href={link} icon={Link2} key={link} meta="Shared in chat" title={link.replace(/^https?:\/\/(www\.)?/i, "")} />)}</ul></Section>}
      {code.length > 0 && <Section icon={FileCode2} meta={String(code.length)} title="Code"><ul>{code.map((message) => <LibraryItem icon={FileCode2} key={message.id} meta={author(message.sender)} title={message.text.split("\n")[0]} />)}</ul></Section>}
      {images.length > 0 && <Section icon={ImageIcon} meta={String(images.length)} title="Images"><ul>{images.map((message) => <LibraryItem icon={ImageIcon} key={message.id} meta={author(message.sender)} title={message.text || "Shared image"} />)}</ul></Section>}
    </div>
  );
}

function ReviewTab({ room, api }: { room: SwapRoom; api: SwapRoomsApi }) {
  const [stars, setStars] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState("");
  const completed = room.sessions.filter((session) => session.status === "completed").length;
  const partner = firstName(room);
  const cardClass = "rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm)";

  if (room.review) {
    return (
      <div className={cn(cardClass, "grid animate-in justify-items-center gap-2 py-6 text-center duration-200 fade-in")}>
        <span className="flex gap-0.5 text-(--warning)">{Array.from({ length: 5 }, (_, index) => <Star className={index < room.review!.stars ? "fill-current" : "opacity-30"} key={index} size={20} />)}</span>
        <strong className="text-sm font-bold">Thanks for your review</strong>
        {room.review.text && <p className="text-[13px] wrap-anywhere text-(--text-muted)">&ldquo;{room.review.text}&rdquo;</p>}
        <p className="text-xs text-(--text-subtle)">It counts towards {partner}&apos;s Trust Score.</p>
      </div>
    );
  }

  if (completed === 0) {
    return (
      <p className={cn(cardClass, "flex items-start gap-2 text-[13px] text-(--text-muted)")}>
        <Lock className="mt-0.5 shrink-0" size={14} /> You can review {partner} after your first completed session.
      </p>
    );
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stars) return;

    api.setRoomField(room.id, { review: { stars, text: text.trim() } });
    toast.success("Your review was saved.");
  }

  return (
    <form className={cn(cardClass, "grid gap-4")} onSubmit={submit}>
      <div>
        <h3 className="text-sm font-bold">How was learning with {partner}?</h3>
        <p className="mt-0.5 text-xs text-(--text-muted)">{completed} {completed === 1 ? "session" : "sessions"} completed. Your rating counts towards their Trust Score.</p>
      </div>
      <div aria-label="Rating" className="flex gap-1" onMouseLeave={() => setHovered(0)} role="radiogroup">
        {[1, 2, 3, 4, 5].map((value) => (
          <button aria-checked={stars === value} aria-label={`${value} ${value === 1 ? "star" : "stars"}`} className="rounded p-0.5 text-(--warning) transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--primary-solid)" key={value} onClick={() => setStars(value)} onMouseEnter={() => setHovered(value)} role="radio" type="button">
            <Star className={value <= (hovered || stars) ? "fill-current" : "opacity-40"} size={26} />
          </button>
        ))}
      </div>
      <textarea aria-label="Written review" className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={500} onChange={(event) => setText(event.target.value)} placeholder="What went well? (optional)" rows={3} value={text} />
      <Button disabled={!stars} type="submit">Submit review</Button>
    </form>
  );
}

interface PlanPanelProps {
  id: string;
  room: SwapRoom;
  api: SwapRoomsApi;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onJoin: (session: SwapSession) => void;
  onSchedule: () => void;
}

/** The learning side of a room: goals, sessions, shared material and the review. */
export function PlanPanel({ id, room, api, tab, onTab, onJoin, onSchedule }: PlanPanelProps) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-(--bg)">
      <div className={cn("shrink-0 border-b border-(--line) bg-(--surface) p-3", id === "room-drawer" && "pr-12")}>
        <SegmentedTabs id={id} label="Swap details" onChange={onTab} tabs={PANEL_TABS} value={tab} />
      </div>
      <div className="min-h-0 flex-1 animate-in overflow-y-auto p-3 duration-200 fade-in" key={tab}>
        {tab === "Plan" && <PlanTab api={api} room={room} />}
        {tab === "Sessions" && <SessionsTab api={api} onJoin={onJoin} onSchedule={onSchedule} room={room} />}
        {tab === "Library" && <LibraryTab room={room} />}
        {tab === "Review" && <ReviewTab api={api} room={room} />}
      </div>
    </div>
  );
}
