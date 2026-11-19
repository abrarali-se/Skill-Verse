"use client";

import { CalendarClock, CalendarPlus, Check, CheckCircle2, ChevronDown, Clock3, ExternalLink, FileCode2, MessageSquareText, GraduationCap, History, Image as ImageIcon, Link2, Lock, Pin, Plus, Scale, Sparkles, Star, Trash2, Video, X, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";

import { ErrorNote, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { Badge } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { appFetch } from "@/lib/app-api";
import { formatMinutes, formatWhen, MEETING_LENGTHS, MEETING_STATUS_LABELS, planProgress, type RoomGoal, type RoomMedia, type RoomMeeting, type Side } from "@/modules/peer-to-peer/lib/swap-room";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { messagePreview, type ChatMessage } from "@/shared/chat/chat";
import { formatTime } from "@/shared/chat/chat-parts";
import { ImageViewer } from "@/shared/chat/image-viewer";
import { JOIN_EARLY_MS } from "@/shared/video-call/types";
import type { NewMeeting, SwapRoomApi } from "./use-swap-room";

export const PANEL_TABS = ["Plan", "Sessions", "Media", "Saved", "Review"] as const;
export type PanelTab = (typeof PANEL_TABS)[number];

export interface RoomInfo {
  conversationId: string;
  partnerName: string;
  youTeach: string | null;
  youLearn: string | null;
  open: boolean;
}

const first = (name: string) => name.split(" ")[0];

export function ProgressRing({ percent, size = 36, label }: { percent: number; size?: number; label?: string }) {
  const stroke = size > 50 ? 5 : 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ height: size, width: size }}>
      <svg aria-hidden="true" className="size-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle className="stroke-(--surface-3)" cx={size / 2} cy={size / 2} fill="none" r={radius} strokeWidth={stroke} />
        <circle className="stroke-(--primary-solid) transition-[stroke-dashoffset] duration-500 ease-smooth" cx={size / 2} cy={size / 2} fill="none" r={radius} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - percent / 100)} strokeLinecap="round" strokeWidth={stroke} />
      </svg>
      {/* The text shrinks to fit inside the ring, so "100%" never spills over the edge. */}
      <span className={cn("absolute leading-none font-bold tracking-tight whitespace-nowrap tabular-nums", size > 50 && "font-heading")} style={{ fontSize: Math.round((size - stroke * 2) * ((label ?? `${percent}%`).length >= 4 ? 0.26 : 0.32)) }}>{label ?? `${percent}%`}</span>
    </span>
  );
}

/** One clearly separated block of the panel, which can be folded away. */
function Section({ icon: Icon, title, subtitle, meta, defaultOpen = true, children }: { icon: LucideIcon; title: string; subtitle?: string | null; meta?: string; defaultOpen?: boolean; children: ReactNode }) {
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

function GoalItem({ goal, api, upNext, canEdit }: { goal: RoomGoal; api: SwapRoomApi; upNext: boolean; canEdit: boolean }) {
  return (
    <li className="group flex items-start gap-1">
      <label className={cn("flex min-w-0 flex-1 items-start gap-2.5 rounded-md p-1.5 transition-colors duration-150", canEdit && "cursor-pointer hover:bg-(--surface-2)")}>
        <input checked={goal.done} className="peer sr-only" disabled={!canEdit} onChange={() => void api.toggleGoal(goal.id, !goal.done)} type="checkbox" />
        <span className={cn("mt-px grid size-4.5 shrink-0 place-items-center rounded border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-(--primary-solid)", goal.done ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong)")}>
          {goal.done && <Check size={12} strokeWidth={3.5} />}
        </span>
        <span className={cn("min-w-0 text-[13px] leading-snug wrap-anywhere", goal.done ? "text-(--text-subtle) line-through" : "font-medium")}>
          {goal.title}
          {upNext && <span className="ml-1.5 inline-block rounded bg-(--primary-soft) px-1 py-px text-[10.5px] font-bold text-(--on-primary-soft)">Up next</span>}
        </span>
      </label>
      {canEdit && (
        <Button aria-label={`Remove ${goal.title}`} className="opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100" onClick={() => void api.removeGoal(goal.id)} size="icon-xs" type="button" variant="ghost">
          <Trash2 size={13} />
        </Button>
      )}
    </li>
  );
}

function GoalSection({ info, teacher, api }: { info: RoomInfo; teacher: Side; api: SwapRoomApi }) {
  const [title, setTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const goals = (api.room?.goals ?? []).filter((goal) => goal.teacher === teacher);
  const open = goals.filter((goal) => !goal.done);
  const done = goals.filter((goal) => goal.done);
  const skill = teacher === "me" ? info.youTeach : info.youLearn;

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    void api.addGoal(teacher, title.trim());
    setTitle("");
  }

  return (
    <Section icon={teacher === "me" ? Sparkles : GraduationCap} meta={`${done.length}/${goals.length}`} subtitle={skill} title={teacher === "me" ? `You teach ${first(info.partnerName)}` : `${first(info.partnerName)} teaches you`}>
      <div className="h-1 overflow-hidden rounded-full bg-(--surface-3)">
        <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${goals.length ? (done.length / goals.length) * 100 : 0}%` }} />
      </div>

      {open.length > 0 && <ul className="mt-2 grid gap-0.5">{open.map((goal, index) => <GoalItem api={api} canEdit={info.open} goal={goal} key={goal.id} upNext={index === 0} />)}</ul>}
      {goals.length > 0 && open.length === 0 && <p className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-(--primary-text)"><CheckCircle2 size={14} /> All goals done</p>}
      {goals.length === 0 && <p className="mt-2 text-[13px] text-(--text-muted)">{teacher === "me" ? "List the topics you'll teach, in order." : `Add what you want ${first(info.partnerName)} to cover.`}</p>}

      {done.length > 0 && (
        <div className="mt-1.5">
          <button aria-expanded={showDone} className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" onClick={() => setShowDone((value) => !value)} type="button">
            <ChevronDown className={cn("transition-transform duration-200", showDone && "rotate-180")} size={13} /> {done.length} completed
          </button>
          {showDone && <ul className="grid animate-in gap-0.5 duration-200 fade-in">{done.map((goal) => <GoalItem api={api} canEdit={info.open} goal={goal} key={goal.id} upNext={false} />)}</ul>}
        </div>
      )}

      {info.open && (
        <div className="mt-2 border-t border-(--line) pt-2">
          {adding ? (
            <form className="flex animate-in items-center gap-1 duration-150 fade-in" onSubmit={handleAdd}>
              <Input aria-label="New goal" autoFocus className="h-8 text-[13px]" maxLength={120} onChange={(event) => setTitle(event.target.value)} placeholder="What should be covered?" value={title} />
              <Button aria-label="Save goal" disabled={!title.trim()} size="icon-sm" type="submit"><Check size={15} /></Button>
              <Button aria-label="Stop adding" onClick={() => { setAdding(false); setTitle(""); }} size="icon-sm" type="button" variant="ghost"><X size={15} /></Button>
            </form>
          ) : (
            <button className="inline-flex items-center gap-1.5 rounded px-1.5 py-1 text-[13px] font-semibold text-(--primary-text) hover:underline" onClick={() => setAdding(true)} type="button"><Plus size={14} /> Add a goal</button>
          )}
        </div>
      )}
    </Section>
  );
}

function BalanceSection({ meetings }: { meetings: RoomMeeting[] }) {
  const total = (teacher: Side) => meetings.filter((meeting) => meeting.status === "completed" && meeting.teacher === teacher).reduce((sum, meeting) => sum + meeting.minutes, 0);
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
      {all === 0 && <p className="mt-2 text-xs text-(--text-subtle)">Completed sessions are counted here.</p>}
    </Section>
  );
}

function PlanTab({ info, api }: { info: RoomInfo; api: SwapRoomApi }) {
  const { done, total, percent } = planProgress(api.room?.goals ?? []);

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3.5 rounded-xl border border-(--line) bg-(--surface) p-3 shadow-(--shadow-sm)">
        <ProgressRing percent={percent} size={58} />
        <span className="grid min-w-0">
          <strong className="text-sm font-bold">{total === 0 ? "No goals yet" : percent === 100 ? "Plan complete" : "Overall progress"}</strong>
          <small className="text-[13px] text-(--text-muted)">{total === 0 ? "Agree on what you'll cover, then tick it off." : `${done} of ${total} goals done`}</small>
        </span>
      </div>
      <GoalSection api={api} info={info} teacher="me" />
      <GoalSection api={api} info={info} teacher="them" />
      <BalanceSection meetings={api.room?.meetings ?? []} />
    </div>
  );
}

function MeetingRow({ meeting, info, api }: { meeting: RoomMeeting; info: RoomInfo; api: SwapRoomApi }) {
  const now = useNow();
  const start = new Date(meeting.startsAt).getTime();
  const started = start <= now;
  // Same window as the Sessions page: the call opens a little before the start and stays open until the session ends.
  const joinable = start - now <= JOIN_EARLY_MS && now < start + meeting.minutes * 60_000;
  const tones = { proposed: "warning", confirmed: "success", completed: "neutral", declined: "danger", cancelled: "danger" } as const;

  return (
    <li className="rounded-lg bg-(--surface-2) p-2.5">
      <div className="flex items-start justify-between gap-2">
        <strong className="min-w-0 text-[13px] font-semibold wrap-anywhere">{meeting.topic}</strong>
        <Badge tone={tones[meeting.status]}>{meeting.status === "proposed" && !meeting.proposedByMe ? "Needs your reply" : MEETING_STATUS_LABELS[meeting.status]}</Badge>
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-(--text-muted)"><Clock3 size={12} /> {formatWhen(meeting.startsAt)} · {meeting.minutes} min</p>
      <p className="mt-0.5 text-xs text-(--text-subtle)">{meeting.teacher === "me" ? "You teach" : `${first(info.partnerName)} teaches`}</p>
      {meeting.note && <p className="mt-1 text-xs text-(--text-muted) wrap-anywhere">{meeting.note}</p>}

      {info.open && meeting.status === "proposed" && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {meeting.proposedByMe ? (
            <Button onClick={() => void api.answerMeeting(meeting.id, "cancel")} size="xs" type="button" variant="outline">Withdraw</Button>
          ) : (
            <>
              <Button onClick={() => void api.answerMeeting(meeting.id, "accept")} size="xs" type="button">Accept</Button>
              <Button onClick={() => void api.answerMeeting(meeting.id, "decline")} size="xs" type="button" variant="outline">Decline</Button>
            </>
          )}
        </div>
      )}
      {info.open && meeting.status === "confirmed" && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {joinable ? (
            <Button asChild size="xs"><Link href={`/call/${meeting.id}`}><Video size={13} /> Join call</Link></Button>
          ) : (
            !started && <span className="inline-flex h-6 items-center gap-1 text-[11.5px] text-(--text-subtle)"><Video size={12} /> Call opens {Math.round(JOIN_EARLY_MS / 60_000)} min before</span>
          )}
          {started ? (
            <Button onClick={() => void api.answerMeeting(meeting.id, "complete")} size="xs" type="button" variant="outline"><CheckCircle2 size={13} /> Mark complete</Button>
          ) : (
            <Button onClick={() => void api.answerMeeting(meeting.id, "cancel")} size="xs" type="button" variant="ghost">Cancel</Button>
          )}
        </div>
      )}
    </li>
  );
}

function SessionsTab({ info, api, onSchedule }: { info: RoomInfo; api: SwapRoomApi; onSchedule: () => void }) {
  const meetings = api.room?.meetings ?? [];
  const upcoming = meetings.filter((meeting) => meeting.status === "confirmed").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const waiting = meetings.filter((meeting) => meeting.status === "proposed").sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = meetings.filter((meeting) => ["completed", "declined", "cancelled"].includes(meeting.status)).sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return (
    <div className="grid gap-3">
      <Button className="w-full" disabled={!info.open} onClick={onSchedule} type="button"><CalendarPlus size={15} /> Schedule a session</Button>

      {waiting.length > 0 && (
        <Section icon={Clock3} meta={String(waiting.length)} title="Waiting for a reply">
          <ul className="grid gap-2">{waiting.map((meeting) => <MeetingRow api={api} info={info} key={meeting.id} meeting={meeting} />)}</ul>
        </Section>
      )}

      <Section icon={CalendarClock} meta={String(upcoming.length)} title="Upcoming">
        {upcoming.length ? <ul className="grid gap-2">{upcoming.map((meeting) => <MeetingRow api={api} info={info} key={meeting.id} meeting={meeting} />)}</ul> : <p className="text-[13px] text-(--text-muted)">Nothing confirmed yet.</p>}
      </Section>

      {past.length > 0 && (
        <Section defaultOpen={false} icon={History} meta={String(past.length)} title="Past sessions">
          <ul className="grid gap-2">{past.map((meeting) => <MeetingRow api={api} info={info} key={meeting.id} meeting={meeting} />)}</ul>
        </Section>
      )}
    </div>
  );
}

function ShowInChat({ onClick }: { onClick: () => void }) {
  return (
    <Button aria-label="Show in chat" className="shrink-0" onClick={onClick} size="icon-xs" title="Show in chat" type="button" variant="ghost">
      <MessageSquareText size={14} />
    </Button>
  );
}

/** Shared files for each chat, kept between visits to the tab. */
const mediaCache = new Map<string, RoomMedia>();

function MediaTab({ info, refreshKey, onShowInChat }: { info: RoomInfo; refreshKey: number; onShowInChat: (messageId: string) => void }) {
  const [media, setMedia] = useState<RoomMedia | null>(() => mediaCache.get(info.conversationId) ?? null);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const value = await appFetch<RoomMedia>(`/api/chat/${info.conversationId}/media`);
      mediaCache.set(info.conversationId, value);
      setMedia(value);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load shared files.");
    }
  }, [info.conversationId]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  if (error && !media) return <ErrorNote message={error} />;
  if (!media) return <RowsSkeleton label="Loading shared files" rows={3} />;

  if (!media.photos.length && !media.links.length && !media.code.length) {
    return (
      <div className="rounded-xl border border-(--line) bg-(--surface) p-4 text-[13px] text-(--text-muted)">
        <ImageIcon className="mb-2 text-(--text-subtle)" size={16} />
        Photos, links and code you share in the chat collect here, so you can find them later.
      </div>
    );
  }

  const who = (mine: boolean) => (mine ? "You" : first(info.partnerName));

  return (
    <div className="grid gap-3">
      {media.photos.length > 0 && (
        <Section icon={ImageIcon} meta={String(media.photos.length)} title="Photos">
          <ul className="grid grid-cols-3 gap-1.5">
            {media.photos.map((photo) => (
              <li key={photo.id}>
                <button
                  className="relative block aspect-square w-full overflow-hidden rounded-lg border border-(--line) bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-(--primary-solid)"
                  onClick={() => setViewing(photo.id)}
                  title={photo.caption || `Shared by ${who(photo.mine)}`}
                  type="button"
                >
                  <Image alt={photo.caption || "Shared photo"} className="object-cover transition-transform duration-300 hover:scale-105" fill sizes="120px" src={photo.url} unoptimized />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {media.links.length > 0 && (
        <Section icon={Link2} meta={String(media.links.length)} title="Links">
          <ul>
            {media.links.map((link) => (
              <li className="flex items-center gap-1" key={link.url}>
                <a className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1.5 transition-colors duration-150 hover:bg-(--surface-2)" href={link.url} rel="noopener noreferrer nofollow ugc" target="_blank" title="Open link">
                  <Link2 className="shrink-0 text-(--text-subtle)" size={15} />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-[13px] font-medium">{link.url.replace(/^https?:\/\/(www\.)?/i, "")}</span>
                    <small className="text-xs text-(--text-subtle)">{who(link.mine)}</small>
                  </span>
                  <ExternalLink className="shrink-0 text-(--text-subtle)" size={13} />
                </a>
                <ShowInChat onClick={() => onShowInChat(link.id)} />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {media.code.length > 0 && (
        <Section icon={FileCode2} meta={String(media.code.length)} title="Code">
          <ul>
            {media.code.map((item) => (
              <li key={item.id}>
                <button className="flex w-full items-center gap-2.5 rounded-md p-1.5 text-left transition-colors duration-150 hover:bg-(--surface-2)" onClick={() => onShowInChat(item.id)} title="Show in chat" type="button">
                  <FileCode2 className="shrink-0 text-(--text-subtle)" size={15} />
                  <span className="grid min-w-0 flex-1">
                    <code className="truncate font-mono text-[12.5px]">{item.preview}</code>
                    <small className="text-xs text-(--text-subtle)">{who(item.mine)}</small>
                  </span>
                  <MessageSquareText className="shrink-0 text-(--text-subtle)" size={14} />
                </button>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <ImageViewer
        images={media.photos.map((photo) => ({ id: photo.id, url: photo.url, caption: photo.caption, createdAt: photo.createdAt, by: who(photo.mine) }))}
        onClose={() => setViewing(null)}
        onShowInChat={onShowInChat}
        startId={viewing}
      />
    </div>
  );
}


function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return <span className="flex gap-0.5 text-(--warning)">{Array.from({ length: 5 }, (_, index) => <Star className={index < value ? "fill-current" : "opacity-30"} key={index} size={size} />)}</span>;
}

function ReviewTab({ info, api }: { info: RoomInfo; api: SwapRoomApi }) {
  const room = api.room;
  const [editing, setEditing] = useState(false);
  const [stars, setStars] = useState(room?.myReview?.stars ?? 0);
  const [hovered, setHovered] = useState(0);
  const [text, setText] = useState(room?.myReview?.body ?? "");
  const [saving, setSaving] = useState(false);
  const partner = first(info.partnerName);
  const card = "rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm)";

  if (!room) return null;

  if (room.completedSessions === 0) {
    return <p className={cn(card, "flex items-start gap-2 text-[13px] text-(--text-muted)")}><Lock className="mt-0.5 shrink-0" size={14} /> You can review {partner} after your first completed session.</p>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stars) return;
    setSaving(true);
    if (await api.saveReview(stars, text.trim())) setEditing(false);
    setSaving(false);
  }

  return (
    <div className="grid gap-3">
      {room.myReview && !editing ? (
        <div className={cn(card, "grid animate-in justify-items-center gap-2 py-6 text-center duration-200 fade-in")}>
          <Stars size={20} value={room.myReview.stars} />
          <strong className="text-sm font-bold">Your review of {partner}</strong>
          {room.myReview.body && <p className="text-[13px] wrap-anywhere text-(--text-muted)">&ldquo;{room.myReview.body}&rdquo;</p>}
          <Button onClick={() => { setStars(room.myReview!.stars); setText(room.myReview!.body ?? ""); setEditing(true); }} size="sm" type="button" variant="outline">Edit review</Button>
        </div>
      ) : (
        <form className={cn(card, "grid gap-4")} onSubmit={(event) => void submit(event)}>
          <div>
            <h3 className="text-sm font-bold">How was learning with {partner}?</h3>
            <p className="mt-0.5 text-xs text-(--text-muted)">{room.completedSessions} {room.completedSessions === 1 ? "session" : "sessions"} completed. Your rating shows on their profile.</p>
          </div>
          <div aria-label="Rating" className="flex gap-1" onMouseLeave={() => setHovered(0)} role="radiogroup">
            {[1, 2, 3, 4, 5].map((value) => (
              <button aria-checked={stars === value} aria-label={`${value} ${value === 1 ? "star" : "stars"}`} className="rounded p-0.5 text-(--warning) transition-transform duration-150 hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--primary-solid)" key={value} onClick={() => setStars(value)} onMouseEnter={() => setHovered(value)} role="radio" type="button">
                <Star className={value <= (hovered || stars) ? "fill-current" : "opacity-40"} size={26} />
              </button>
            ))}
          </div>
          <textarea aria-label="Written review" className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={500} onChange={(event) => setText(event.target.value)} placeholder="What went well? What could be better? (optional)" rows={3} value={text} />
          <div className="flex justify-end gap-2">
            {editing && <Button onClick={() => setEditing(false)} type="button" variant="outline">Cancel</Button>}
            <Button disabled={!stars || saving} type="submit">{saving ? "Saving" : room.myReview ? "Save review" : "Submit review"}</Button>
          </div>
        </form>
      )}

      <div className={card}>
        <h3 className="mb-2 text-sm font-bold">{partner}&apos;s review of you</h3>
        {room.theirReview ? (
          <div className="grid gap-1.5"><Stars value={room.theirReview.stars} />{room.theirReview.body && <p className="text-[13px] wrap-anywhere text-(--text-muted)">&ldquo;{room.theirReview.body}&rdquo;</p>}</div>
        ) : (
          <p className="text-[13px] text-(--text-muted)">{room.myReview ? `${partner} hasn't reviewed you yet.` : "Leave your review first to see theirs."}</p>
        )}
      </div>
    </div>
  );
}

/** Saved messages: what's pinned for both of you, and what you starred for yourself. */
function SavedTab({ info, pinned, refreshKey, onShowInChat }: { info: RoomInfo; pinned: ChatMessage[]; refreshKey: number; onShowInChat: (messageId: string) => void }) {
  const [starred, setStarred] = useState<ChatMessage[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    appFetch<ChatMessage[]>(`/api/chat/${info.conversationId}/message-actions`)
      .then((list) => !cancelled && setStarred(list))
      .catch((loadError: Error) => !cancelled && setError(loadError.message));
    return () => {
      cancelled = true;
    };
  }, [info.conversationId, refreshKey]);

  const row = (message: ChatMessage) => (
    <li key={message.id}>
      <button className="flex w-full items-start gap-2.5 rounded-md p-1.5 text-left transition-colors duration-150 hover:bg-(--surface-2)" onClick={() => onShowInChat(message.id)} title="Show in chat" type="button">
        <span className="grid min-w-0 flex-1">
          <span className="line-clamp-2 text-[13px]">{messagePreview(message) || "Photo"}</span>
          <small className="text-xs text-(--text-subtle)">{message.mine ? "You" : first(info.partnerName)} · {new Date(message.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, {formatTime(message.createdAt)}</small>
        </span>
        <MessageSquareText className="mt-0.5 shrink-0 text-(--text-subtle)" size={14} />
      </button>
    </li>
  );

  return (
    <div className="grid gap-3">
      <Section icon={Pin} meta={String(pinned.length)} subtitle="Both of you see these at the top of the chat" title="Pinned">
        {pinned.length ? <ul>{pinned.map(row)}</ul> : <p className="text-[13px] text-(--text-muted)">Pin a message from its menu to keep it handy. Up to three stay pinned.</p>}
      </Section>
      <Section icon={Star} meta={starred ? String(starred.length) : undefined} subtitle="Only you can see your stars" title="Starred">
        {error && !starred && <ErrorNote message={error} />}
        {!starred && !error && <RowsSkeleton label="Loading starred messages" rows={2} />}
        {starred && (starred.length ? <ul>{starred.map(row)}</ul> : <p className="text-[13px] text-(--text-muted)">Star messages you want to find again, like links, notes or code.</p>)}
      </Section>
    </div>
  );
}

export function RoomPanel({ id, info, api, tab, onTab, onSchedule, onShowInChat, mediaKey, pinned, savedKey }: { id: string; info: RoomInfo; api: SwapRoomApi; tab: PanelTab; onTab: (tab: PanelTab) => void; onSchedule: () => void; onShowInChat: (messageId: string) => void; mediaKey: number; pinned: ChatMessage[]; savedKey: number }) {
  return (
    <div className="flex h-full min-h-0 flex-col bg-(--bg)">
      <div className={cn("shrink-0 border-b border-(--line) bg-(--surface) p-3", id === "room-drawer" && "pr-12")}>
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

const LENGTH_OPTIONS = MEETING_LENGTHS.map((value) => ({ value: String(value), label: formatMinutes(value).replace("m", " min").replace("h", " hr") }));

export function ScheduleForm({ info, goals, onClose, onSubmit }: { info: RoomInfo; goals: RoomGoal[]; onClose: () => void; onSubmit: (meeting: NewMeeting) => Promise<boolean> }) {
  const partner = first(info.partnerName);
  const [teacher, setTeacher] = useState<Side>("me");
  const topics = goals.filter((goal) => goal.teacher === teacher && !goal.done).map((goal) => goal.title);
  const [topic, setTopic] = useState(topics[0] ?? "");
  const [date, setDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}`;
  });
  const [time, setTime] = useState("19:00");
  const [minutes, setMinutes] = useState("60");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const label = "grid gap-1 text-[12.5px] font-semibold text-(--text-muted)";

  function handleTeacher(value: string) {
    const next = value as Side;
    setTeacher(next);
    setTopic(goals.find((goal) => goal.teacher === next && !goal.done)?.title ?? "");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!topic.trim()) return;
    setSaving(true);
    const done = await onSubmit({ teacher, topic: topic.trim(), startsAt: new Date(`${date}T${time}`).toISOString(), minutes: Number(minutes), note: note.trim() || undefined });
    setSaving(false);
    if (done) onClose();
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <Select label="Who teaches in this session?" onChange={handleTeacher} options={[{ value: "me", label: `You teach ${info.youTeach ?? ""}`.trim() }, { value: "them", label: `${partner} teaches ${info.youLearn ?? ""}`.trim() }]} value={teacher} />
      <label className={label}>
        What will you cover?
        <Input className="h-10 font-normal text-(--text)" list="session-topics" maxLength={120} onChange={(event) => setTopic(event.target.value)} placeholder="Pick a goal or type a topic" required value={topic} />
        <datalist id="session-topics">{topics.map((item) => <option key={item} value={item} />)}</datalist>
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>Date<Input className="h-10 font-normal text-(--text)" min={today} onChange={(event) => setDate(event.target.value)} required type="date" value={date} /></label>
        <label className={label}>Time<Input className="h-10 font-normal text-(--text)" onChange={(event) => setTime(event.target.value)} required type="time" value={time} /></label>
        <Select label="Length" onChange={setMinutes} options={LENGTH_OPTIONS} value={minutes} />
      </div>
      <label className={label}>
        Note (optional)
        <Input className="h-10 font-normal text-(--text)" maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="For example: bring your laptop with VS Code ready" value={note} />
      </label>
      <p className="text-xs text-(--text-subtle)">Times are in your timezone. {partner} can accept or decline.</p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving || !topic.trim()} type="submit">{saving ? "Sending" : `Send to ${partner}`}</Button>
      </div>
    </form>
  );
}
