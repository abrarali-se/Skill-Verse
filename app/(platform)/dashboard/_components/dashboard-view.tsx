"use client";

import { ArrowLeftRight, ArrowRight, BookOpenCheck, CalendarClock, CalendarPlus, Check, CheckCircle2, Clock3, Eye, EyeOff, GraduationCap, Inbox, Plus, Search, Sparkles, Star } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useCallback, useState } from "react";

import { Badge, Card, CardHeader, EmptyState, ErrorNote, RowsSkeleton, SegmentedTabs, StatCard } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import type { SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { useAppUser } from "@/shared/auth/app-user-context";

interface Overview {
  checklist: {
    emailVerified: boolean;
    hasPhoto: boolean;
    hasAbout: boolean;
    hasTeachSkill: boolean;
    hasLearnSkill: boolean;
    hasAvailability: boolean;
  };
  totals: {
    teaching: number;
    learning: number;
    demand: number;
    pendingRequests: number;
    sentRequests: number;
    activeSwaps: number;
    upcomingSessions: number;
    completedSessions: number;
    trust: number;
    rating: number;
    reviews: number;
    goalsDone: number;
    goalsTotal: number;
    taughtMinutes: number;
    learnedMinutes: number;
  };
  weeks: { start: string; sessions: number; messages: number }[];
  upcoming: { id: string; topic: string; startsAt: string; minutes: number; youTeach: boolean; partner: string }[];
  listings: SkillListing[];
}

const EASE = [0.22, 1, 0.36, 1] as const;
const firstName = (name: string) => name.split(/\s+/)[0];
const hours = (minutes: number) => (minutes < 60 ? `${minutes}m` : `${Math.round((minutes / 60) * 10) / 10}h`);
const shortDate = (value: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(value));
const sessionWhen = (value: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

function setupSteps(checklist: Overview["checklist"]) {
  return [
    { done: checklist.hasTeachSkill, title: "List a skill you can teach", href: "/skills/new", action: "Create post" },
    { done: checklist.hasLearnSkill, title: "Say what you want to learn back", href: "/skills", action: "Open posts" },
    { done: checklist.hasAvailability, title: "Say when you're free", href: "/skills", action: "Open skills" },
    { done: checklist.hasAbout, title: "Introduce yourself", href: "/account/profile", action: "Edit profile" },
    { done: checklist.hasPhoto, title: "Add a profile picture", href: "/account/profile", action: "Add photo" },
    { done: checklist.emailVerified, title: "Verify your email", href: "/account/security", action: "Check" },
  ];
}

/** A progress ring with the figure in the middle. The label below names it, so colour is never the only cue. */
function Ring({ value, max, label, display, note, href }: { value: number; max: number; label: string; display: string; note: string; href?: string }) {
  const reduced = useReducedMotion();
  const size = 92;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const share = max > 0 ? Math.min(value / max, 1) : 0;

  const body = (
    <>
      <span className="relative grid place-items-center">
        <svg aria-hidden className="size-[70px] -rotate-90 sm:size-[92px]" viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size / 2} cy={size / 2} fill="none" r={radius} stroke="var(--surface-3)" strokeWidth={stroke} />
          <motion.circle
            animate={{ strokeDashoffset: circumference * (1 - share) }}
            cx={size / 2}
            cy={size / 2}
            fill="none"
            initial={{ strokeDashoffset: reduced ? circumference * (1 - share) : circumference }}
            r={radius}
            stroke="var(--primary-solid)"
            strokeDasharray={circumference}
            strokeLinecap="round"
            strokeWidth={stroke}
            transition={{ duration: 1, ease: EASE }}
          />
        </svg>
        <span className="absolute font-heading text-base font-extrabold tabular-nums sm:text-xl">{display}</span>
      </span>
      <span className="grid min-w-0 gap-0.5 text-center">
        <strong className="text-[12.5px] font-bold sm:text-[13.5px]">{label}</strong>
        <small className="line-clamp-2 text-[11px] leading-snug text-(--text-muted) sm:text-[12px]">{note}</small>
      </span>
    </>
  );

  return href ? (
    <Link aria-label={`${label}: ${display}. ${note}`} className="grid content-start justify-items-center gap-2 rounded-xl p-1 transition sm:gap-2.5 sm:p-2-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href={href}>
      {body}
    </Link>
  ) : (
    <div aria-label={`${label}: ${display}. ${note}`} className="grid content-start justify-items-center gap-2 p-1 sm:gap-2.5 sm:p-2" role="group">
      {body}
    </div>
  );
}

function ProgressCard({ data }: { data: Overview }) {
  const steps = setupSteps(data.checklist);
  const done = steps.filter((step) => step.done).length;
  const { goalsDone, goalsTotal, trust } = data.totals;

  return (
    <Card>
      <CardHeader description="Where you stand right now" title="Your progress" />
      <div className="grid grid-cols-3 gap-1 p-3 sm:gap-2 sm:p-4">
        <Ring display={`${Math.round((done / steps.length) * 100)}%`} href={done < steps.length ? "#setup" : undefined} label="Profile" max={steps.length} note={`${done} of ${steps.length} steps`} value={done} />
        <Ring display={goalsTotal ? `${Math.round((goalsDone / goalsTotal) * 100)}%` : "–"} href="/messages" label="Swap goals" max={goalsTotal} note={goalsTotal ? `${goalsDone} of ${goalsTotal} done` : "Set goals in a swap"} value={goalsDone} />
        <Ring display={String(trust)} label="Trust score" max={100} note="Grows with sessions and reviews" value={trust} />
      </div>
    </Card>
  );
}

/** Weekly activity as bars, one series at a time, with a hover tooltip and a table for screen readers. */
function ActivityCard({ weeks }: { weeks: Overview["weeks"] }) {
  const reduced = useReducedMotion();
  const [series, setSeries] = useState<"Sessions" | "Messages">("Messages");
  const [hover, setHover] = useState<number | null>(null);
  const key = series === "Sessions" ? "sessions" : "messages";
  const values = weeks.map((week) => week[key]);
  const peak = Math.max(...values, 1);
  // A rounded top for the scale, so the gridlines land on whole numbers.
  const step = peak <= 4 ? 1 : Math.ceil(peak / 4);
  const top = step * Math.ceil(peak / step);
  const total = values.reduce((sum, value) => sum + value, 0);
  const thisWeek = values.at(-1) ?? 0;
  const lastWeek = values.at(-2) ?? 0;

  return (
    <Card>
      <CardHeader
        actions={<SegmentedTabs id="activity" label="Activity series" onChange={(value) => { setSeries(value); setHover(null); }} tabs={["Messages", "Sessions"] as const} value={series} />}
        description="The last eight weeks"
        title="Activity"
      />
      <div className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <p>
            <span className="font-heading text-2xl font-extrabold tabular-nums">{thisWeek}</span>{" "}
            <span className="text-[13px] text-(--text-muted)">{series.toLowerCase()} this week</span>
          </p>
          <p className="text-[13px] text-(--text-muted)">
            {thisWeek === lastWeek ? "Same as last week" : thisWeek > lastWeek ? `${thisWeek - lastWeek} more than last week` : `${lastWeek - thisWeek} fewer than last week`} · {total} in eight weeks
          </p>
        </div>

        <div className="relative h-40 sm:h-44" onMouseLeave={() => setHover(null)}>
          {/* Recessive gridlines with whole-number labels. */}
          {[0, 0.5, 1].map((fraction) => (
            <div className="absolute inset-x-0 flex items-center gap-2" key={fraction} style={{ bottom: `calc(${fraction * 100}% * 0.86 + 1.5rem)` }}>
              <span className="w-6 text-right text-[11px] text-(--text-subtle) tabular-nums">{Math.round(top * fraction)}</span>
              <span className="h-px flex-1 bg-(--line)" />
            </div>
          ))}
          <div className="absolute inset-x-0 top-0 bottom-6 ml-8 flex items-end gap-1.5 sm:gap-2">
            {weeks.map((week, index) => {
              const value = week[key];
              const height = top ? (value / top) * 100 : 0;
              return (
                <button
                  aria-label={`Week of ${shortDate(week.start)}: ${value} ${series.toLowerCase()}`}
                  className="group relative flex h-full flex-1 items-end justify-center focus-visible:outline-none"
                  key={week.start}
                  onBlur={() => setHover(null)}
                  onFocus={() => setHover(index)}
                  onMouseEnter={() => setHover(index)}
                  type="button"
                >
                  <motion.span
                    animate={{ height: `${Math.max(height, value ? 3 : 0)}%` }}
                    className={cn("w-full max-w-9 rounded-t-[4px] bg-(--primary-solid) transition-opacity duration-150", hover !== null && hover !== index && "opacity-45", index === weeks.length - 1 && hover === null && "ring-2 ring-(--primary-soft-line)")}
                    initial={{ height: reduced ? `${height}%` : "0%" }}
                    transition={{ duration: 0.6, delay: reduced ? 0 : index * 0.04, ease: EASE }}
                  />
                  {hover === index && (
                    <span className="pointer-events-none absolute bottom-full z-10 mb-2 w-max rounded-lg border border-(--line) bg-(--surface) px-2.5 py-1.5 text-left shadow-(--shadow-md)" style={{ bottom: `calc(${height}% + 0.5rem)` }}>
                      <span className="block text-[11px] text-(--text-muted)">Week of {shortDate(week.start)}</span>
                      <span className="block text-[13px] font-bold tabular-nums">{value} {series.toLowerCase()}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="absolute inset-x-0 bottom-0 ml-8 flex gap-1.5 sm:gap-2">
            {weeks.map((week, index) => (
              // Phones label every other week, counting back from this one, so the dates never crowd.
              <span className={cn("flex-1 text-center text-[11px] whitespace-nowrap text-(--text-subtle)", (weeks.length - 1 - index) % 2 === 1 && "max-sm:invisible")} key={week.start}>{index === weeks.length - 1 ? "This wk" : shortDate(week.start)}</span>
            ))}
          </div>
        </div>

        <table className="sr-only">
          <caption>{series} per week</caption>
          <thead><tr><th>Week starting</th><th>{series}</th></tr></thead>
          <tbody>{weeks.map((week) => <tr key={week.start}><td>{shortDate(week.start)}</td><td>{week[key]}</td></tr>)}</tbody>
        </table>
      </div>
    </Card>
  );
}

function UpNextCard({ data }: { data: Overview }) {
  const { upcoming, totals } = data;

  return (
    <Card>
      <CardHeader
        actions={<Link className="group inline-flex items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href="/messages">Open chats <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" size={13} /></Link>}
        title="Up next"
      />
      <div className="grid gap-2 p-4">
        {totals.pendingRequests > 0 && (
          <Link className="flex items-center gap-3 rounded-lg border border-(--warning-line) bg-(--warning-soft) px-3 py-2.5 transition-colors duration-150 hover:border-(--warning)" href="/swaps">
            <Inbox className="shrink-0 text-(--warning)" size={17} />
            <span className="min-w-0 flex-1 text-[13.5px]"><strong className="font-bold">{totals.pendingRequests} swap {totals.pendingRequests === 1 ? "request" : "requests"}</strong> waiting for your reply</span>
            <ArrowRight className="shrink-0 text-(--text-muted)" size={15} />
          </Link>
        )}
        {upcoming.length === 0 ? (
          <div className="grid justify-items-center gap-2 rounded-lg border border-dashed border-(--line-strong) p-5 text-center">
            <CalendarPlus className="text-(--text-subtle)" size={20} />
            <p className="text-[13.5px] font-semibold">No sessions booked</p>
            <p className="text-[12.5px] text-(--text-muted)">{totals.activeSwaps ? "Propose one from a swap chat." : "Find a match and start a swap first."}</p>
            <Button asChild size="sm" variant="outline"><Link href={totals.activeSwaps ? "/messages" : "/matches"}>{totals.activeSwaps ? "Open chats" : "Find matches"}</Link></Button>
          </div>
        ) : (
          <ul className="grid gap-2">
            {upcoming.map((session) => (
              <li className="flex items-center gap-3 rounded-lg border border-(--line) px-3 py-2.5" key={session.id}>
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                  <CalendarClock size={17} />
                </span>
                <span className="grid min-w-0 flex-1">
                  <strong className="truncate text-[13.5px] font-bold">{session.topic}</strong>
                  <small className="truncate text-[12.5px] text-(--text-muted)">{sessionWhen(session.startsAt)} · {hours(session.minutes)} · {session.youTeach ? "you teach" : "you learn"} with {firstName(session.partner)}</small>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

/** Time taught against time learned. Each bar is labelled, so the colour only adds emphasis. */
function BalanceCard({ totals }: { totals: Overview["totals"] }) {
  const reduced = useReducedMotion();
  const rows = [
    { label: "You taught", minutes: totals.taughtMinutes, icon: Sparkles },
    { label: "You learned", minutes: totals.learnedMinutes, icon: GraduationCap },
  ];
  const peak = Math.max(...rows.map((row) => row.minutes), 1);
  const empty = rows.every((row) => row.minutes === 0);

  return (
    <Card>
      <CardHeader description="From completed sessions" title="Give and take" />
      <div className="grid gap-4 p-5">
        {rows.map(({ label, minutes, icon: Icon }) => (
          <div key={label}>
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <span className="flex items-center gap-1.5 font-semibold"><Icon className="text-(--text-subtle)" size={14} /> {label}</span>
              <span className="font-bold tabular-nums">{hours(minutes)}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-(--surface-3)">
              <motion.span
                animate={{ width: `${(minutes / peak) * 100}%` }}
                className="block h-full rounded-full bg-(--primary-solid)"
                initial={{ width: reduced ? `${(minutes / peak) * 100}%` : "0%" }}
                transition={{ duration: 0.8, ease: EASE }}
              />
            </div>
          </div>
        ))}
        <p className="text-[12.5px] text-(--text-muted)">
          {empty ? "Complete your first session to see your balance." : totals.taughtMinutes >= totals.learnedMinutes ? "You've given at least as much as you've taken. Nice." : "You've learned more than you've taught so far."}
        </p>
      </div>
    </Card>
  );
}

function SetupCard({ checklist }: { checklist: Overview["checklist"] }) {
  const steps = setupSteps(checklist);
  const nextIndex = steps.findIndex((step) => !step.done);
  if (nextIndex === -1) return null;

  return (
    <Card id="setup">
      <CardHeader description={`${steps.filter((step) => step.done).length} of ${steps.length} done`} title="Finish setting up" />
      <ul className="divide-y divide-(--line)">
        {steps.map((step, index) => (
          <li className={cn("flex items-center gap-3 px-5 py-3", index === nextIndex && "bg-(--surface-2)")} key={step.title}>
            <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold", step.done ? "border-transparent bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong) text-(--text-muted)")}>
              {step.done ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span className={cn("min-w-0 flex-1 text-[13.5px]", step.done ? "text-(--text-subtle) line-through" : "font-semibold")}>{step.title}</span>
            {!step.done && (
              <Button asChild size="xs" variant={index === nextIndex ? "default" : "outline"}>
                <Link href={step.href}>{step.action}</Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

function SkillsCard({ listings }: { listings: SkillListing[] }) {
  return (
    <Card>
      <CardHeader actions={<Link className="group inline-flex items-center gap-1 text-[13px] font-semibold text-(--primary-text) hover:underline" href="/skills">View all <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" size={13} /></Link>} title="My skills" />
      {listings.length === 0 ? (
        <EmptyState icon={BookOpenCheck} text="Add your first skill to start matching." title="No skills yet" />
      ) : (
        <ul className="divide-y divide-(--line)">
          {listings.map((item) => (
            <li key={item.id}>
              <Link className="flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-(--surface-2)" href={`/skills/${item.id}`}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">{item.type === "teach" ? <Sparkles size={15} /> : <GraduationCap size={15} />}</span>
                <span className="grid min-w-0 flex-1">
                  <strong className="truncate text-sm font-bold">{item.skillName}</strong>
                  <small className="text-[12.5px] text-(--text-muted)">{item.type === "teach" ? "Can teach" : "Want to learn"}{item.stats.demand > 0 ? ` · ${item.stats.demand} ${item.type === "teach" ? "want this" : "can teach"}` : ""}</small>
                </span>
                {item.visibility === "public" ? <Eye aria-label="Visible" className="shrink-0 text-(--text-subtle)" size={15} /> : <EyeOff aria-label="Hidden" className="shrink-0 text-(--text-subtle)" size={15} />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function DashboardView() {
  const user = useAppUser();
  const load = useCallback(() => appFetch<Overview>("/api/me/overview"), []);
  const { data, error, loading } = useApiData(load, "/api/me/overview");
  const isNew = Boolean(data && data.totals.activeSwaps === 0 && data.totals.completedSessions === 0);
  const today = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6 sm:gap-4">
        <div className="min-w-0">
          {/* Data only loads in the browser, so the date always uses the visitor's own time zone. */}
          <p className="min-h-5 text-[12.5px] font-semibold text-(--text-muted) sm:text-[13px]">{data ? today : ""}</p>
          <h1 className="mt-0.5 font-heading text-[1.4rem] sm:text-[clamp(1.5rem,2.6vw,1.9rem)] leading-tight font-extrabold tracking-[-0.02em] wrap-anywhere">
            {isNew ? `Welcome to Skill-Verse, ${firstName(user.name)}` : `Welcome back, ${firstName(user.name)}`}
          </h1>
        </div>
        {/* Two equal buttons across the width on phones, side by side on the right on wider screens. */}
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          <Button asChild variant="outline"><Link href="/matches"><Search size={16} /> Find matches</Link></Button>
          <Button asChild><Link href="/skills/new"><Plus size={16} /> Add a skill</Link></Button>
        </div>
      </header>

      {error && <ErrorNote message={error} />}
      {loading && !data && <Card><RowsSkeleton label="Loading your dashboard" rows={6} /></Card>}

      {data && (
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
            <Link className="rounded-xl focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href="/messages"><StatCard icon={ArrowLeftRight} label="Active swaps" note={data.totals.sentRequests ? `${data.totals.sentRequests} sent, waiting` : "Swaps you're in now"} value={data.totals.activeSwaps} /></Link>
            <StatCard icon={CheckCircle2} label="Sessions done" note={`${hours(data.totals.taughtMinutes + data.totals.learnedMinutes)} of learning together`} value={data.totals.completedSessions} />
            <StatCard icon={Star} label="Reviews" note={data.totals.reviews ? `${data.totals.rating.toFixed(1)} average rating` : "No reviews yet"} value={data.totals.reviews} />
            <Link className="rounded-xl focus-visible:outline-2 focus-visible:outline-(--primary-solid)" href="/matches"><StatCard icon={Clock3} label="Want your skills" note="People learning what you teach" value={data.totals.demand} /></Link>
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <div className="grid min-w-0 gap-4">
              <ProgressCard data={data} />
              <ActivityCard weeks={data.weeks} />
              <SkillsCard listings={data.listings} />
            </div>
            {/* On phones "Up next" leads, since it is what someone opens the app to check. */}
            <div className="grid min-w-0 gap-4 max-xl:order-first">
              <UpNextCard data={data} />
              <SetupCard checklist={data.checklist} />
              <BalanceCard totals={data.totals} />
              {isNew && (
                <Card className="p-5">
                  <div className="flex items-center gap-2">
                    <h2 className="font-heading text-base font-extrabold">How a swap works</h2>
                    <Badge tone="primary">New</Badge>
                  </div>
                  <ol className="mt-3 grid gap-2 text-[13.5px] text-(--text-muted)">
                    {["List what you teach and want to learn", "Get matched and send a request", "Plan goals and sessions in the chat", "Complete sessions and review each other"].map((text, index) => (
                      <li className="flex gap-2.5" key={text}><span className="grid size-5 shrink-0 place-items-center rounded-full bg-(--surface-3) text-[11px] font-bold text-(--text)">{index + 1}</span>{text}</li>
                    ))}
                  </ol>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
