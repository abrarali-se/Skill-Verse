"use client";

import {
  ArrowLeftRight,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CalendarX2,
  Check,
  CheckCircle2,
  Clock3,
  Download,
  GraduationCap,
  MessagesSquare,
  Plus,
  Sparkles,
  Star,
  Target,
  Timer,
  Video,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Drawer } from "@/components/app-ui/drawer";
import { Modal } from "@/components/app-ui/modal";
import { Avatar, Badge, Card, EmptyState, PageHeader, RowsSkeleton, SampleNote, SegmentedTabs, StatCard } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { makeSampleSessions, SAMPLE_PARTNERS, type SampleSession, type SessionStatus } from "@/shared/video-call/sample-data";

const TABS = ["Upcoming", "Needs reply", "Past", "Cancelled"] as const;
type Tab = (typeof TABS)[number];

/** A call can be joined from this long before it starts. */
const JOIN_EARLY_MS = 10 * 60_000;
const LENGTHS = [30, 45, 60, 90, 120];

const STATUS: Record<SessionStatus, { label: string; tone: "success" | "warning" | "neutral" | "danger" | "info" }> = {
  confirmed: { label: "Confirmed", tone: "success" },
  proposed: { label: "Waiting for reply", tone: "warning" },
  completed: { label: "Completed", tone: "info" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  missed: { label: "Missed", tone: "danger" },
};

const startOf = (session: SampleSession) => Date.parse(session.startsAt);
const endOf = (session: SampleSession) => startOf(session) + session.minutes * 60_000;
const first = (name: string) => name.split(" ")[0];
const timeText = (value: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const dayKey = (time: number) => new Date(time).toDateString();
const lengthText = (minutes: number) => (minutes < 60 ? `${minutes} min` : minutes % 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes / 60} hr`);

function dayHeading(time: number, now: number) {
  if (dayKey(time) === dayKey(now)) return "Today";
  if (dayKey(time) === dayKey(now + 86_400_000)) return "Tomorrow";
  if (dayKey(time) === dayKey(now - 86_400_000)) return "Yesterday";
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date(time));
}

function countdown(ms: number) {
  if (ms <= 0) return "Now";
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.floor((ms % 60_000) / 1000);
  if (minutes >= 60 * 24) return `in ${Math.floor(minutes / 1440)} days`;
  if (minutes >= 60) return `in ${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
  return `in ${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** A calendar file for the session, so it can be added to Google, Outlook or Apple Calendar. */
function downloadIcs(session: SampleSession) {
  const stamp = (time: number) => new Date(time).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Skill-Verse//Sessions//EN",
    "BEGIN:VEVENT",
    `UID:${session.id}@skill-verse.tech`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(startOf(session))}`,
    `DTEND:${stamp(endOf(session))}`,
    `SUMMARY:${session.topic} with ${session.partner.name}`,
    `DESCRIPTION:Skill-Verse swap session. Join from your Sessions page.`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `${session.topic.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics` });
  link.click();
  URL.revokeObjectURL(url);
}

const subscribeNothing = () => () => {};
/** True once the page is running in the browser, where the sample times are made. */
const useMounted = () => useSyncExternalStore(subscribeNothing, () => true, () => false);

function useTicking(everyMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

function RoleTag({ youTeach }: { youTeach: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-bold", youTeach ? "bg-(--primary-soft) text-(--on-primary-soft)" : "bg-(--info-soft) text-(--info)")}>
      {youTeach ? <Sparkles size={11} /> : <GraduationCap size={11} />} {youTeach ? "You teach" : "You learn"}
    </span>
  );
}

/** The very next session, big, with a live countdown and the join button. */
function NextSessionCard({ session, now, onOpen }: { session: SampleSession; now: number; onOpen: () => void }) {
  const untilStart = startOf(session) - now;
  const live = untilStart <= 0 && now < endOf(session);
  const canJoin = untilStart <= JOIN_EARLY_MS && now < endOf(session);
  const progress = live ? Math.min(100, ((now - startOf(session)) / (session.minutes * 60_000)) * 100) : 0;

  return (
    <Card className="relative overflow-hidden">
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_120%_at_100%_0%,var(--primary-soft),transparent_60%)]" />
      <div className="relative grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {live ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-(--danger-soft) px-2.5 py-0.5 text-[12px] font-bold text-(--danger)"><span className="size-2 animate-pulse rounded-full bg-(--danger)" /> Live now</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-(--surface-2) px-2.5 py-0.5 text-[12px] font-bold text-(--text-muted)"><Timer size={12} /> Next session</span>
            )}
            <RoleTag youTeach={session.youTeach} />
          </div>
          <h2 className="mt-3 font-heading text-[clamp(1.35rem,2.4vw,1.75rem)] leading-tight font-extrabold">{session.topic}</h2>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-(--text-muted)">
            <span className="flex items-center gap-2">
              <Avatar initials={session.partner.initials} size="sm" url={null} />
              <span>with <strong className="font-semibold text-(--text)">{session.partner.name}</strong></span>
            </span>
            <span className="flex items-center gap-1.5"><CalendarDays size={14} /> {dayHeading(startOf(session), now)}, {timeText(session.startsAt)}</span>
            <span className="flex items-center gap-1.5"><Clock3 size={14} /> {lengthText(session.minutes)}</span>
          </div>
          {live && (
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
              <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-1000" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>

        <div className="grid justify-items-start gap-3 lg:justify-items-end">
          <p className="font-heading text-3xl font-extrabold tabular-nums">{live ? "Started" : countdown(untilStart)}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onOpen} type="button" variant="outline">Details</Button>
            {canJoin ? (
              <Button asChild><Link href={`/call/${session.id}`}><Video size={16} /> Join call</Link></Button>
            ) : (
              <Button asChild variant="outline"><Link href={`/call/${session.id}`}><Video size={16} /> Test camera</Link></Button>
            )}
          </div>
          {!canJoin && <small className="text-xs text-(--text-subtle)">You can join 10 minutes before it starts.</small>}
        </div>
      </div>
    </Card>
  );
}

/** Seven days from today, with a dot for each day that has sessions. */
function WeekStrip({ sessions, now, selected, onSelect }: { sessions: SampleSession[]; now: number; selected: string | null; onSelect: (day: string | null) => void }) {
  const days = Array.from({ length: 7 }, (_, index) => now + index * 86_400_000);
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {days.map((time) => {
        const key = dayKey(time);
        const count = sessions.filter((session) => dayKey(startOf(session)) === key && session.status !== "cancelled").length;
        const active = selected === key;
        const date = new Date(time);
        return (
          <button
            aria-label={`${date.toDateString()}, ${count} ${count === 1 ? "session" : "sessions"}`}
            aria-pressed={active}
            className={cn("grid justify-items-center gap-1 rounded-xl border py-2.5 transition-colors duration-150", active ? "border-(--primary-solid) bg-(--primary-soft)" : "border-(--line) bg-(--surface) hover:bg-(--surface-2)")}
            key={key}
            onClick={() => onSelect(active ? null : key)}
            type="button"
          >
            <span className="text-[11px] font-semibold text-(--text-subtle) uppercase">{date.toLocaleDateString("en-GB", { weekday: "short" })}</span>
            <span className="font-heading text-lg leading-none font-extrabold tabular-nums">{date.getDate()}</span>
            <span className="flex h-1.5 gap-0.5">
              {Array.from({ length: Math.min(count, 3) }, (_, index) => <span className="size-1.5 rounded-full bg-(--primary-solid)" key={index} />)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SessionRow({ session, now, onOpen, onRespond }: { session: SampleSession; now: number; onOpen: () => void; onRespond: (accept: boolean) => void }) {
  const canJoin = session.status === "confirmed" && startOf(session) - now <= JOIN_EARLY_MS && now < endOf(session);
  const needsReply = session.status === "proposed" && !session.proposedByMe;
  const status = STATUS[session.status];

  return (
    <motion.li animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} initial={{ opacity: 0, y: 6 }} layout="position" transition={{ duration: 0.2 }}>
      <div className="group flex flex-wrap items-center gap-4 rounded-xl border border-(--line) bg-(--surface) p-3.5 shadow-(--shadow-sm) transition duration-200 hover:border-(--line-strong) hover:shadow-(--shadow-md) sm:flex-nowrap">
        <button className="grid w-16 shrink-0 justify-items-center rounded-lg bg-(--surface-2) py-2" onClick={onOpen} type="button">
          <span className="font-heading text-[15px] font-extrabold tabular-nums">{timeText(session.startsAt)}</span>
          <span className="text-[11px] text-(--text-subtle)">{lengthText(session.minutes)}</span>
        </button>

        <button className="grid min-w-0 flex-1 gap-1 text-left" onClick={onOpen} type="button">
          <span className="flex flex-wrap items-center gap-2">
            <strong className="truncate text-[14.5px] font-bold group-hover:underline">{session.topic}</strong>
            <RoleTag youTeach={session.youTeach} />
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-(--text-muted)">
            <span className="flex items-center gap-1.5"><Avatar initials={session.partner.initials} size="sm" url={null} /> {session.partner.name}</span>
            {session.goals.length > 0 && <span className="flex items-center gap-1"><Target size={12} /> {session.goals.filter((goal) => goal.done).length}/{session.goals.length} goals</span>}
            {session.rating && <span className="flex items-center gap-1"><Star className="fill-current text-(--warning)" size={12} /> You rated {session.rating}</span>}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {needsReply ? (
            <>
              <Button onClick={() => onRespond(false)} size="sm" type="button" variant="outline"><X size={14} /> Decline</Button>
              <Button onClick={() => onRespond(true)} size="sm" type="button"><Check size={14} /> Accept</Button>
            </>
          ) : canJoin ? (
            <Button asChild size="sm"><Link href={`/call/${session.id}`}><Video size={14} /> Join</Link></Button>
          ) : (
            <Badge tone={status.tone}>{session.status === "proposed" ? `Waiting for ${first(session.partner.name)}` : status.label}</Badge>
          )}
        </div>
      </div>
    </motion.li>
  );
}

function SessionDetails({ session, now, onChange, onCancel, onRespond, onReschedule }: { session: SampleSession; now: number; onChange: (next: SampleSession) => void; onCancel: () => void; onRespond: (accept: boolean) => void; onReschedule: () => void }) {
  const upcoming = (session.status === "confirmed" || session.status === "proposed") && now < endOf(session);
  const canJoin = session.status === "confirmed" && startOf(session) - now <= JOIN_EARLY_MS && now < endOf(session);
  const needsReply = session.status === "proposed" && !session.proposedByMe;
  const status = STATUS[session.status];
  const done = session.goals.filter((goal) => goal.done).length;

  return (
    <div className="flex h-full flex-col">
      <header className="border-b border-(--line) p-5 pr-14">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.tone}>{status.label}</Badge>
          <RoleTag youTeach={session.youTeach} />
        </div>
        <h2 className="mt-2.5 font-heading text-xl leading-tight font-extrabold">{session.topic}</h2>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-(--text-muted)">
          <span className="flex items-center gap-1.5"><CalendarDays size={13} /> {dayHeading(startOf(session), now)}, {timeText(session.startsAt)} to {timeText(new Date(endOf(session)).toISOString())}</span>
          <span className="flex items-center gap-1.5"><Clock3 size={13} /> {lengthText(session.minutes)}</span>
        </p>
      </header>

      <div className="grid flex-1 content-start gap-5 overflow-y-auto p-5">
        <section className="flex items-center gap-3 rounded-xl border border-(--line) p-3">
          <span className="relative"><Avatar initials={session.partner.initials} url={null} />{session.partner.online && <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-(--surface) bg-(--success)" />}</span>
          <span className="grid min-w-0 flex-1">
            <strong className="truncate text-sm font-bold">{session.partner.name}</strong>
            <small className="truncate text-[12.5px] text-(--text-muted)">{session.partner.headline}</small>
          </span>
          <Button asChild size="sm" variant="ghost"><Link href="/messages"><MessagesSquare size={14} /> Message</Link></Button>
        </section>

        <section>
          <h3 className="mb-2 flex items-center justify-between text-[13px] font-bold">
            <span className="flex items-center gap-1.5"><Target size={14} className="text-(--primary-text)" /> Agenda</span>
            {session.goals.length > 0 && <span className="text-xs font-semibold text-(--text-muted) tabular-nums">{done}/{session.goals.length} done</span>}
          </h3>
          {session.goals.length ? (
            <ul className="grid gap-1">
              {session.goals.map((goal, index) => (
                <li key={goal.title}>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] transition-colors duration-150 hover:bg-(--surface-2)">
                    <input
                      checked={goal.done}
                      className="size-4 accent-(--primary-solid)"
                      onChange={() => onChange({ ...session, goals: session.goals.map((item, at) => (at === index ? { ...item, done: !item.done } : item)) })}
                      type="checkbox"
                    />
                    <span className={cn(goal.done && "text-(--text-subtle) line-through")}>{goal.title}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-(--text-muted)">No agenda yet. Add goals in the swap chat&apos;s plan.</p>
          )}
        </section>

        <section>
          <Label className="mb-1.5 block text-[13px] font-bold" htmlFor="session-note">Your notes</Label>
          <textarea
            className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm outline-none transition duration-150 placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
            id="session-note"
            onChange={(event) => onChange({ ...session, note: event.target.value })}
            placeholder="What to prepare, links to share, questions to ask."
            rows={3}
            value={session.note}
          />
        </section>

        {session.status === "completed" && (
          <section className="rounded-xl border border-(--line) p-3">
            <h3 className="text-[13px] font-bold">Your rating</h3>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button aria-label={`${value} stars`} key={value} onClick={() => onChange({ ...session, rating: value })} type="button">
                  <Star className={cn("transition-colors duration-150", value <= (session.rating ?? 0) ? "fill-current text-(--warning)" : "text-(--line-strong)")} size={20} />
                </button>
              ))}
            </div>
          </section>
        )}
        {session.cancelReason && <p className="rounded-xl bg-(--surface-2) p-3 text-[13px] text-(--text-muted)">Reason: {session.cancelReason}</p>}
      </div>

      <footer className="grid gap-2 border-t border-(--line) p-4">
        {needsReply && (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={() => onRespond(false)} type="button" variant="outline"><X size={15} /> Decline</Button>
            <Button onClick={() => onRespond(true)} type="button"><Check size={15} /> Accept</Button>
          </div>
        )}
        {canJoin && <Button asChild><Link href={`/call/${session.id}`}><Video size={16} /> Join call</Link></Button>}
        {upcoming && (
          <div className="flex flex-wrap gap-2">
            <Button className="flex-1" onClick={() => downloadIcs(session)} size="sm" type="button" variant="outline"><Download size={14} /> Add to calendar</Button>
            <Button className="flex-1" onClick={onReschedule} size="sm" type="button" variant="outline"><CalendarClock size={14} /> Reschedule</Button>
            <Button className="flex-1" onClick={onCancel} size="sm" type="button" variant="ghost"><CalendarX2 size={14} /> Cancel</Button>
          </div>
        )}
      </footer>
    </div>
  );
}

/** Propose or move a session. Sample only: it updates this page. */
function ScheduleForm({ initial, onClose, onSubmit }: { initial: SampleSession | null; onClose: () => void; onSubmit: (values: { partnerId: string; topic: string; startsAt: string; minutes: number }) => void }) {
  // Starts on the session's current time, or tomorrow for a new one.
  const [start] = useState(() => new Date(initial ? startOf(initial) : Date.now() + 86_400_000));
  const pad = (value: number) => String(value).padStart(2, "0");
  const [partnerId, setPartnerId] = useState(initial?.partner.id ?? SAMPLE_PARTNERS[0].id);
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [date, setDate] = useState(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
  const [time, setTime] = useState(initial ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : "19:00");
  const [minutes, setMinutes] = useState(String(initial?.minutes ?? 60));
  const [error, setError] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const when = new Date(`${date}T${time}`);
    if (!topic.trim()) return setError("Add a topic, so your partner knows what to prepare.");
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) return setError("Choose a time in the future.");
    onSubmit({ partnerId, topic: topic.trim(), startsAt: when.toISOString(), minutes: Number(minutes) });
  }

  return (
    <form className="grid gap-4" onSubmit={submit}>
      {error && <p className="rounded-lg bg-(--danger-soft) px-3 py-2 text-[13px] text-(--danger)">{error}</p>}
      {!initial && <Select label="Swap partner" onChange={setPartnerId} options={SAMPLE_PARTNERS.map((partner) => ({ value: partner.id, label: partner.name }))} value={partnerId} />}
      <div className="grid gap-1.5">
        <Label htmlFor="schedule-topic">Topic</Label>
        <Input disabled={Boolean(initial)} id="schedule-topic" maxLength={80} onChange={(event) => setTopic(event.target.value)} placeholder="For example: React hooks" value={topic} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5"><Label htmlFor="schedule-date">Date</Label><Input id="schedule-date" onChange={(event) => setDate(event.target.value)} type="date" value={date} /></div>
        <div className="grid gap-1.5"><Label htmlFor="schedule-time">Time</Label><Input id="schedule-time" onChange={(event) => setTime(event.target.value)} type="time" value={time} /></div>
      </div>
      <Select label="Length" onChange={setMinutes} options={LENGTHS.map((value) => ({ value: String(value), label: lengthText(value) }))} value={minutes} />
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button type="submit"><CalendarPlus size={15} /> {initial ? "Propose new time" : "Send proposal"}</Button>
      </div>
    </form>
  );
}

export function SessionsView() {
  const mounted = useMounted();
  const now = useTicking(1000);
  const [sessions, setSessions] = useState<SampleSession[] | null>(null);
  const [tab, setTab] = useState<Tab>("Upcoming");
  const [day, setDay] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [scheduling, setScheduling] = useState<{ session: SampleSession | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  // The sample is made once in the browser, so its times are relative to when the page opened.
  const [openedAt] = useState(() => Date.now());
  const list = useMemo(() => sessions ?? (mounted ? makeSampleSessions(openedAt) : null), [sessions, mounted, openedAt]);
  const update = (next: SampleSession[]) => setSessions(next);
  const change = (session: SampleSession) => list && update(list.map((item) => (item.id === session.id ? session : item)));

  if (!list) {
    return (
      <>
        <PageHeader description="Plan, join and look back on your swap sessions." title="Sessions" />
        <Card><RowsSkeleton label="Loading sessions" rows={5} /></Card>
      </>
    );
  }

  const upcoming = list.filter((session) => (session.status === "confirmed" || session.status === "proposed") && now < endOf(session)).sort((a, b) => startOf(a) - startOf(b));
  const needsReply = upcoming.filter((session) => session.status === "proposed" && !session.proposedByMe);
  const past = list.filter((session) => session.status === "completed" || session.status === "missed" || (session.status === "confirmed" && now >= endOf(session))).sort((a, b) => startOf(b) - startOf(a));
  const cancelled = list.filter((session) => session.status === "cancelled");
  const next = upcoming.find((session) => session.status === "confirmed");
  const weekEnd = now + 7 * 86_400_000;
  const hoursThisWeek = upcoming.filter((session) => session.status === "confirmed" && startOf(session) < weekEnd).reduce((sum, session) => sum + session.minutes, 0) / 60;
  const completed = list.filter((session) => session.status === "completed").length;
  const finished = completed + list.filter((session) => session.status === "missed").length;
  const attendance = finished ? Math.round((completed / finished) * 100) : 100;

  const shown = (tab === "Upcoming" ? upcoming : tab === "Needs reply" ? needsReply : tab === "Past" ? past : cancelled).filter((session) => !day || dayKey(startOf(session)) === day);
  const groups = shown.reduce<{ key: string; label: string; items: SampleSession[] }[]>((all, session) => {
    const key = dayKey(startOf(session));
    const group = all.find((item) => item.key === key);
    if (group) group.items.push(session);
    else all.push({ key, label: dayHeading(startOf(session), now), items: [session] });
    return all;
  }, []);
  const open = list.find((session) => session.id === openId) ?? null;

  function respond(session: SampleSession, accept: boolean) {
    change({ ...session, status: accept ? "confirmed" : "cancelled", cancelReason: accept ? undefined : "You declined this time." });
    toast.success(accept ? `Session with ${first(session.partner.name)} confirmed.` : "Session declined.");
  }

  function cancel(session: SampleSession) {
    setConfirm({
      title: "Cancel this session?",
      description: `${first(session.partner.name)} is told in your chat. You can book another time later.`,
      confirmLabel: "Cancel session",
      danger: true,
      reason: "optional",
      onConfirm: (reason) => {
        change({ ...session, status: "cancelled", cancelReason: reason || "No reason given." });
        setOpenId(null);
        toast.success("Session cancelled.");
      },
    });
  }

  function schedule(values: { partnerId: string; topic: string; startsAt: string; minutes: number }) {
    const existing = scheduling?.session;
    if (existing) {
      change({ ...existing, startsAt: values.startsAt, minutes: values.minutes, status: "proposed", proposedByMe: true });
      toast.success(`New time sent to ${first(existing.partner.name)}.`);
    } else {
      const partner = SAMPLE_PARTNERS.find((item) => item.id === values.partnerId) ?? SAMPLE_PARTNERS[0];
      update([...(list ?? []), { id: `s-new-${Date.now()}`, topic: values.topic, skill: values.topic, partner, startsAt: values.startsAt, minutes: values.minutes, youTeach: true, status: "proposed", proposedByMe: true, goals: [], note: "" }]);
      toast.success(`Proposal sent to ${first(partner.name)}.`);
    }
    setScheduling(null);
    setTab("Upcoming");
  }

  const tabLabels = TABS.map((name) => (name === "Needs reply" && needsReply.length ? (`Needs reply (${needsReply.length})` as Tab) : name));

  return (
    <>
      <PageHeader
        actions={<Button onClick={() => setScheduling({ session: null })} type="button"><Plus size={16} /> Schedule a session</Button>}
        description="Plan, join and look back on your swap sessions."
        title="Sessions"
      />
      <SampleNote>Sessions and calls show example data while their backend is being built.</SampleNote>

      <div className="grid gap-4">
        {next && <NextSessionCard now={now} onOpen={() => setOpenId(next.id)} session={next} />}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon={CalendarCheck2} label="Upcoming" note={`${needsReply.length} waiting for your reply`} value={upcoming.length} />
          <StatCard icon={Clock3} label="Booked this week" note="Hours of confirmed sessions" value={Math.round(hoursThisWeek * 10) / 10} />
          <StatCard icon={CheckCircle2} label="Completed" note="Sessions you finished" value={completed} />
          <StatCard icon={ArrowLeftRight} label="Attendance" note="Of sessions that were due" value={attendance} />
        </div>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-base font-extrabold">The next 7 days</h2>
            {day && <Button onClick={() => setDay(null)} size="xs" type="button" variant="ghost">Show all days</Button>}
          </div>
          <WeekStrip now={now} onSelect={(value) => { setDay(value); setTab("Upcoming"); }} selected={day} sessions={upcoming} />
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedTabs id="sessions" label="Which sessions" onChange={(value) => setTab((value.startsWith("Needs reply") ? "Needs reply" : value) as Tab)} tabs={tabLabels} value={tab === "Needs reply" && needsReply.length ? (`Needs reply (${needsReply.length})` as Tab) : tab} />
        </div>

        {groups.length === 0 ? (
          <Card>
            <EmptyState
              icon={CalendarClock}
              text={tab === "Needs reply" ? "You're all caught up." : tab === "Past" ? "Finished sessions will show here with your notes and ratings." : tab === "Cancelled" ? "Nothing cancelled." : "Propose a time from a swap chat, or schedule one here."}
              title={day ? "Nothing on this day" : tab === "Upcoming" ? "No sessions booked" : `No ${tab.toLowerCase()} sessions`}
            />
          </Card>
        ) : (
          <div className="grid gap-5">
            {groups.map((group) => (
              <section key={group.key}>
                <h3 className="mb-2 text-[12.5px] font-bold tracking-wide text-(--text-subtle) uppercase">{group.label}</h3>
                <ul className="grid gap-2">
                  <AnimatePresence initial={false}>
                    {group.items.map((session) => (
                      <SessionRow key={session.id} now={now} onOpen={() => setOpenId(session.id)} onRespond={(accept) => respond(session, accept)} session={session} />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      <Drawer label="Session details" onClose={() => setOpenId(null)} open={Boolean(open)}>
        {open && (
          <SessionDetails
            now={now}
            onCancel={() => cancel(open)}
            onChange={change}
            onReschedule={() => setScheduling({ session: open })}
            onRespond={(accept) => respond(open, accept)}
            session={open}
          />
        )}
      </Drawer>

      <Modal description={scheduling?.session ? "Your partner gets the new time to accept." : "Your partner can accept or suggest another time."} onClose={() => setScheduling(null)} open={Boolean(scheduling)} title={scheduling?.session ? "Reschedule" : "Schedule a session"}>
        {scheduling && <ScheduleForm initial={scheduling.session} onClose={() => setScheduling(null)} onSubmit={schedule} />}
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
