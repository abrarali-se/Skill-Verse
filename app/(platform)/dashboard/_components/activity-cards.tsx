"use client";

import { ArrowRight, BookOpenCheck, CalendarClock, CalendarPlus, Eye, EyeOff, GraduationCap, Inbox, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { Card, CardHeader, EmptyState, SegmentedTabs } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { EASE, Overview, firstName, hours, sessionWhen, shortDate } from "./overview";

/** Weekly activity as bars, one series at a time, with a hover tooltip and a table for screen readers. */
export function ActivityCard({ weeks }: { weeks: Overview["weeks"] }) {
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

export function UpNextCard({ data }: { data: Overview }) {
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

export function SkillsCard({ listings }: { listings: SkillListing[] }) {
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
