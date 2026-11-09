"use client";

import { ArrowRight, ArrowRightLeft, Check, CheckCheck, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { modules } from "../landing-data";
import { useLanding } from "./landing-provider";

const EASE = [0.22, 1, 0.36, 1] as const;
const SKILLS = ["React", "Python", "UI design", "SQL", "DevOps"];
const WORD_MS = 2400;

/** The words in the headline take turns, so the hero shows the range of skills people trade. */
function RotatingSkill() {
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % SKILLS.length), WORD_MS);
    return () => window.clearInterval(timer);
  }, [reduced]);

  return (
    <span className="relative inline-grid justify-items-start overflow-hidden pb-[0.08em] text-left align-bottom">
      {/* The longest word keeps the line from jumping as words change. */}
      <span aria-hidden className="invisible col-start-1 row-start-1">UI design.</span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ y: "0%", opacity: 1 }}
          className="col-start-1 row-start-1 bg-linear-to-r from-(--primary-text) to-(--accent-2) bg-clip-text text-transparent"
          exit={{ y: "-100%", opacity: 0 }}
          initial={{ y: "100%", opacity: 0 }}
          key={SKILLS[index]}
          transition={{ duration: 0.45, ease: EASE }}
        >
          {SKILLS[index]}.
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">React, Python, UI design, SQL or DevOps.</span>
    </span>
  );
}

/** Example cards that show a match, a chat and progress. They are labelled as an example. */
function MatchCard() {
  return (
    <div className="rounded-2xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-lg)">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-(--success-soft) px-2 py-0.5 text-[11px] font-bold text-(--success)">Full match</span>
        <span className="font-heading text-lg font-extrabold text-(--primary-text)">92%</span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        {[
          { initials: "AK", name: "Ayesha", teaches: "React" },
          { initials: "HR", name: "Hamza", teaches: "Python" },
        ].map((person, index) => (
          <div className="contents" key={person.name}>
            {index === 1 && <ArrowRightLeft className="shrink-0 text-(--text-subtle)" size={16} />}
            <div className="grid min-w-0 justify-items-center gap-1.5 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-(--primary-soft) text-xs font-extrabold text-(--on-primary-soft)">{person.initials}</span>
              <span className="text-[13px] font-bold">{person.name}</span>
              <span className="rounded-md bg-(--surface-2) px-1.5 py-0.5 text-[11px] text-(--text-muted)">teaches {person.teaches}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChatCard() {
  return (
    <div className="grid gap-2 rounded-2xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-lg)">
      <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm border border-(--line) px-3 py-1.5 text-[13px]">Saturday 7pm for hooks?</p>
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-(--primary-soft) px-3 py-1.5 text-[13px]">
        Perfect. Then pandas after.
      </p>
      <span className="ml-auto flex items-center gap-1 text-[11px] text-(--text-subtle)">
        7:02 pm <CheckCheck className="text-(--primary-text)" size={13} />
      </span>
      <div className="mt-1 flex items-center gap-2 rounded-xl bg-(--surface-2) px-3 py-2 text-[12px]">
        <span className="size-2 shrink-0 rounded-full bg-(--success)" />
        <span className="font-semibold">Session confirmed</span>
        <span className="ml-auto text-(--text-subtle)">Sat · 1 hr</span>
      </div>
    </div>
  );
}

function ProgressCard() {
  const reduced = useReducedMotion();
  const bars = [30, 52, 41, 68, 60, 84, 76];
  const circumference = 2 * Math.PI * 26;

  return (
    <div className="rounded-2xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-lg)">
      <div className="flex items-center gap-3">
        <svg aria-hidden className="size-16 -rotate-90" viewBox="0 0 64 64">
          <circle cx="32" cy="32" fill="none" r="26" stroke="var(--surface-3)" strokeWidth="6" />
          <motion.circle
            animate={{ strokeDashoffset: circumference * (1 - 0.78) }}
            cx="32"
            cy="32"
            fill="none"
            initial={{ strokeDashoffset: reduced ? circumference * (1 - 0.78) : circumference }}
            r="26"
            stroke="var(--primary-solid)"
            strokeDasharray={circumference}
            strokeLinecap="round"
            strokeWidth="6"
            transition={{ duration: 1.2, delay: 0.5, ease: EASE }}
          />
        </svg>
        <div>
          <p className="font-heading text-2xl leading-none font-extrabold">78</p>
          <p className="mt-1 text-[12px] text-(--text-muted)">Trust Score</p>
        </div>
      </div>
      <div aria-hidden className="mt-4 flex h-14 items-end gap-1.5">
        {bars.map((height, index) => (
          <motion.span
            animate={{ height: `${height}%` }}
            className="flex-1 rounded-t-[4px] bg-(--primary-solid)/80"
            initial={{ height: reduced ? `${height}%` : "8%" }}
            key={index}
            transition={{ duration: 0.7, delay: 0.6 + index * 0.05, ease: EASE }}
          />
        ))}
      </div>
      <p className="mt-2 text-[11px] text-(--text-subtle)">Sessions this week</p>
    </div>
  );
}

export function Hero() {
  const { ready, scrollToSection, goToModule } = useLanding();

  const entrance = (delay: number) => ({
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    initial: false as const,
    transition: { duration: 0.75, delay: ready ? delay : 0, ease: EASE },
  });

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-32 pb-16 sm:pt-36 lg:pb-24" id="top">
      {/* A soft glow behind the headline. */}
      <div aria-hidden className="pointer-events-none absolute top-10 left-1/2 -z-10 h-[28rem] w-[min(60rem,100%)] -translate-x-1/2 rounded-full bg-(--glow) blur-3xl" />

      <div className="mx-auto max-w-5xl px-5 text-center sm:px-8">
        <motion.button
          {...entrance(0)}
          className="group mx-auto inline-flex items-center gap-2 rounded-full border border-(--line) bg-(--surface-glass) py-1 pr-3 pl-1 text-[13px] font-semibold text-(--text-muted) backdrop-blur transition-colors duration-200 hover:border-(--primary-soft-line) hover:text-(--text)"
          onClick={() => goToModule("swap")}
          type="button"
        >
          <span className="inline-flex items-center gap-1 rounded-full bg-(--primary-soft) px-2 py-0.5 text-[12px] font-bold text-(--on-primary-soft)">
            <Sparkles size={12} /> Live
          </span>
          Skill Swap is open. Mentoring and AI tutor are next.
          <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" size={14} />
        </motion.button>

        <motion.h1
          {...entrance(0.06)}
          className="mx-auto mt-6 max-w-4xl font-heading text-[clamp(2.6rem,6.4vw,5rem)] leading-[1.02] font-extrabold tracking-[-0.045em] text-balance"
          id="hero-title"
        >
          Trade what you know.
          <br />
          Learn <RotatingSkill />
        </motion.h1>

        <motion.p {...entrance(0.14)} className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-(--text-muted)">
          Skill-Verse matches IT and CS graduates who can teach each other, then gives you a private room to plan
          sessions, chat and track progress, all on one profile that shows what you can really do.
        </motion.p>

        <motion.div {...entrance(0.22)} className="mt-9 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/signup">
              Start swapping free
              <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-1" />
            </Link>
          </Button>
          <Button onClick={() => scrollToSection("#modules")} size="lg" type="button" variant="outline">
            See how it works
          </Button>
        </motion.div>

        <motion.ul {...entrance(0.28)} className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2">
          {["Free to join", "Two-way matching", "One profile for everything"].map((fact) => (
            <li className="flex items-center gap-1.5 text-sm font-medium text-(--text-muted)" key={fact}>
              <Check className="text-(--primary-text)" size={15} strokeWidth={2.75} />
              {fact}
            </li>
          ))}
        </motion.ul>
      </div>

      <motion.div {...entrance(0.34)} className="relative mx-auto mt-14 max-w-5xl px-5 sm:px-8">
        <div className="grid gap-4 text-left sm:grid-cols-3">
          {[MatchCard, ChatCard, ProgressCard].map((Card, index) => (
            <div className={index === 1 ? "sm:-translate-y-4" : undefined} key={index}>
              <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 6 + index, repeat: Infinity, ease: "easeInOut", delay: index * 0.6 }}>
                <Card />
              </motion.div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[12px] text-(--text-subtle)">Example profile and data</p>

        <ul className="mt-10 flex flex-wrap justify-center gap-2">
          {modules.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                className="flex items-center gap-2 rounded-full border border-(--line) bg-(--surface) px-3.5 py-1.5 text-[13px] font-semibold text-(--text-muted) transition-colors duration-200 hover:border-(--primary-soft-line) hover:text-(--text)"
                onClick={() => goToModule(id)}
                type="button"
              >
                <Icon className="text-(--primary-text)" size={15} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </motion.div>
    </section>
  );
}
