"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Award } from "lucide-react";
import { AnimatePresence, animate, motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { gapStats, journey, modules } from "../landing-data";
import { Reveal, SectionHeading } from "./section-heading";

const RADIUS = 58;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function CountUp({ value, decimals, suffix }: { value: number; decimals: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });

  useEffect(() => {
    if (!inView) return;

    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (current) => {
        if (ref.current) ref.current.textContent = `${current.toFixed(decimals)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, value, decimals, suffix]);

  // The final figure is in the markup, so it is correct before any animation runs.
  return <span ref={ref}>{`${value.toFixed(decimals)}${suffix}`}</span>;
}

export function JourneySection() {
  const [step, setStep] = useState(0);
  const rootRef = useRef<HTMLElement>(null);
  const current = journey[step];

  useEffect(() => {
    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-journey-step]").forEach((element, index) => {
        ScrollTrigger.create({
          trigger: element,
          start: "top 62%",
          end: "bottom 62%",
          onToggle: (self) => {
            if (self.isActive) setStep(index);
          },
        });
      });
    }, rootRef);

    return () => context.revert();
  }, []);

  return (
    <section
      aria-labelledby="journey-title"
      className="relative border-y border-(--line) bg-(--surface)/70 py-24 backdrop-blur-[2px] sm:py-32 lg:py-40"
      id="case-study"
      ref={rootRef}
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          description="Tutorials rarely prove what you can do, courses only go one way, and code alone comes without guidance. Skill-Verse was built for the gap between them."
          eyebrow="Why this matters"
          id="journey-title"
          title="Degrees prove theory. Employers hire capability."
        />

        <Reveal className="mt-14 grid overflow-hidden rounded-xl border border-(--line) bg-(--bg) sm:grid-cols-3">
          {gapStats.map((stat, index) => (
            <div
              className={cn(
                "group p-7 transition-colors duration-300 hover:bg-(--surface-2) lg:p-9",
                index > 0 && "border-t border-(--line) sm:border-t-0 sm:border-l",
              )}
              key={stat.label}
            >
              <p className="font-heading text-[clamp(2.4rem,4.4vw,3.5rem)] leading-none font-extrabold tracking-tight text-(--primary-text)">
                <CountUp decimals={stat.decimals} suffix={stat.suffix} value={stat.value} />
              </p>
              <p className="mt-3 min-h-11 text-[15px] leading-snug text-(--text-muted)">{stat.label}</p>
              <div aria-hidden="true" className="mt-5 h-1 overflow-hidden rounded-full bg-(--surface-3)">
                <motion.div
                  className="h-full rounded-full bg-(--primary-solid)"
                  initial={{ width: 0 }}
                  transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                  viewport={{ once: true, amount: 0.8 }}
                  whileInView={{ width: stat.bar === null ? "100%" : `${stat.bar}%` }}
                />
              </div>
            </div>
          ))}
        </Reveal>
        <p className="mt-10 text-center text-[13px] text-(--text-subtle)">
          Pakistan&apos;s IT/CS graduate market. Source: P@SHA, 2025-26, as cited in the Skill-Verse project proposal.
        </p>

        <div className="mt-24 grid items-start gap-10 lg:mt-36 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:gap-20">
          {/* On small screens only the score card sticks, so the story stays readable beneath it. */}
          <div className="contents lg:sticky lg:top-24 lg:z-10 lg:block">
            <SectionHeading
              align="left"
              eyebrow="Case study: an example learner"
              id="journey-example"
              title="Ten weeks. Four modules. One profile."
            />

            <div className="sticky top-20 z-10 rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-lg) sm:p-6 lg:static lg:mt-8">
              <div className="flex items-center gap-4 sm:gap-6">
                <div className="relative size-22 shrink-0 sm:size-36">
                  <svg aria-hidden="true" className="size-full -rotate-90" viewBox="0 0 136 136">
                    <circle className="fill-none stroke-(--surface-3)" cx="68" cy="68" r={RADIUS} strokeWidth="11" />
                    <motion.circle
                      animate={{ strokeDashoffset: CIRCUMFERENCE * (1 - current.score / 100) }}
                      className="fill-none stroke-(--primary-solid)"
                      cx="68"
                      cy="68"
                      initial={false}
                      r={RADIUS}
                      strokeDasharray={CIRCUMFERENCE}
                      strokeLinecap="round"
                      strokeWidth="11"
                      transition={{ type: "spring", stiffness: 70, damping: 18 }}
                    />
                  </svg>
                  <div className="absolute inset-0 grid place-content-center text-center">
                    <motion.strong
                      animate={{ scale: 1 }}
                      className="font-heading text-2xl leading-none font-extrabold sm:text-4xl"
                      initial={{ scale: 1.12 }}
                      key={current.score}
                    >
                      {current.score}
                    </motion.strong>
                    <small className="mt-0.5 text-[10px] text-(--text-subtle) sm:text-xs">Trust Score</small>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="font-heading font-extrabold sm:text-lg">Ayesha, CS graduate</p>
                  <p className="text-xs text-(--text-subtle)">An example, not a real user</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <AnimatePresence initial={false}>
                      {journey.slice(0, step + 1).map(({ proof }) => (
                        <motion.span
                          animate={{ opacity: 1, scale: 1 }}
                          className="inline-flex items-center gap-1 rounded-md bg-(--primary-soft) px-2.5 py-1 text-[11px] font-bold text-(--on-primary-soft) sm:text-xs"
                          exit={{ opacity: 0, scale: 0.8 }}
                          initial={{ opacity: 0, scale: 0.8 }}
                          key={proof}
                          layout
                        >
                          <Award size={12} />
                          {proof}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <ol className="grid gap-5 lg:gap-0">
            {journey.map(({ when, title, body, moduleId }, index) => {
              const details = modules.find((item) => item.id === moduleId)!;
              const Icon = details.icon;
              const active = step === index;

              return (
                <li className="lg:flex lg:min-h-[68svh] lg:items-center" data-journey-step key={when}>
                  <div
                    className={cn(
                      "rounded-xl border p-6 transition-all duration-500 sm:p-8",
                      active
                        ? "border-(--primary-soft-line) bg-(--bg) opacity-100 shadow-(--shadow-md)"
                        : "border-transparent opacity-45",
                    )}
                  >
                    <p className="flex items-center gap-2.5 text-sm font-bold text-(--primary-text)">
                      <span className="grid size-9 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                        <Icon size={17} />
                      </span>
                      {when} · {details.label}
                    </p>
                    <h3 className="mt-4 font-heading text-[clamp(1.5rem,2.5vw,2rem)] leading-tight font-extrabold tracking-[-0.02em]">
                      {title}
                    </h3>
                    <p className="mt-3 text-[17px] leading-relaxed text-(--text-muted)">{body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <Reveal className="mt-10 text-center text-[13px] text-(--text-subtle) lg:mt-0">
          This journey is an illustration of how the modules fit together. Names, timings and scores are examples.
        </Reveal>
      </div>
    </section>
  );
}
