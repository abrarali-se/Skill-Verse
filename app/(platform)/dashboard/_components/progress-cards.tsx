"use client";

import { Check, GraduationCap, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";

import { Card, CardHeader } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EASE, Overview, hours, setupSteps } from "./overview";

/** A progress ring with the figure in the middle. The label below names it, so colour is never the only cue. */
export function Ring({ value, max, label, display, note, href }: { value: number; max: number; label: string; display: string; note: string; href?: string }) {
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

export function ProgressCard({ data }: { data: Overview }) {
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

/** Time taught against time learned. Each bar is labelled, so the colour only adds emphasis. */
export function BalanceCard({ totals }: { totals: Overview["totals"] }) {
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

export function SetupCard({ checklist }: { checklist: Overview["checklist"] }) {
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
