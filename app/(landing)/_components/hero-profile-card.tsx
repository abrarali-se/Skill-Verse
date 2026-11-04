"use client";

import { ArrowRight, BadgeCheck } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { modules, type ModuleId } from "../landing-data";
import { useLanding } from "./landing-provider";

const PROGRESS: Record<ModuleId, string> = {
  swap: "React for Python · 12 sessions",
  mentor: "API design course · In progress",
  projects: "Team project · Shipped",
  ai: "Interview roadmap · Week 3",
};

const CYCLE_MS = 3600;

/** One example profile, showing how all four modules build a single record. */
export function HeroProfileCard() {
  const { goToModule } = useLanding();
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || reduced) return;

    const timer = window.setInterval(() => setActive((value) => (value + 1) % modules.length), CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [paused, reduced]);

  return (
    <div
      className="rounded-xl border border-(--line) bg-(--surface) shadow-(--shadow-lg)"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className="flex items-center gap-3.5 border-b border-(--line) p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-(--primary-soft) font-heading font-extrabold text-(--on-primary-soft)">
          AK
        </span>
        <p className="grid min-w-0 flex-1 gap-0.5">
          <strong className="flex items-center gap-1.5 font-heading font-extrabold">
            Ayesha Khan <BadgeCheck className="shrink-0 text-(--primary-text)" size={16} />
          </strong>
          <small className="text-[13px] text-(--text-muted)">CS graduate · Example profile</small>
        </p>
        <p className="grid shrink-0 justify-items-end">
          <strong className="font-heading text-2xl leading-none font-extrabold text-(--primary-text)">78</strong>
          <small className="mt-1 text-xs text-(--text-subtle)">Trust Score</small>
        </p>
      </div>

      <ul className="grid gap-1 p-2.5">
        {modules.map(({ id, label, icon: Icon }, index) => {
          const selected = active === index;

          return (
            <li key={id}>
              <button
                className="group relative flex w-full items-center gap-3 rounded-lg p-2.5 text-left focus-visible:outline-2 focus-visible:outline-(--primary-solid)"
                onClick={() => goToModule(id)}
                onFocus={() => setActive(index)}
                onPointerEnter={() => setActive(index)}
                type="button"
              >
                {selected && (
                  <motion.span
                    className="absolute inset-0 rounded-lg bg-(--surface-2)"
                    layoutId="hero-row"
                    transition={{ type: "spring", stiffness: 300, damping: 34 }}
                  />
                )}
                <span
                  className={cn(
                    "relative grid size-9 shrink-0 place-items-center rounded-lg transition-colors duration-300",
                    selected ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--surface-3) text-(--text-muted)",
                  )}
                >
                  <Icon size={17} />
                </span>
                <span className="relative grid min-w-0 flex-1">
                  <strong className="text-sm font-bold">{label}</strong>
                  <small className="truncate text-[13px] text-(--text-muted)">{PROGRESS[id]}</small>
                </span>
                <ArrowRight
                  className="relative shrink-0 text-(--text-subtle) opacity-0 transition duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
                  size={16}
                />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex items-center gap-3 border-t border-(--line) px-5 py-3.5">
        <div aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-(--surface-3)">
          <div className="h-full w-[78%] rounded-full bg-(--primary-solid)" />
        </div>
        <AnimatePresence initial={false} mode="wait">
          <motion.p
            animate={{ opacity: 1 }}
            className="w-44 text-right text-xs text-(--text-muted)"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key={active}
            transition={{ duration: 0.2 }}
          >
            {modules[active].label} counts here too
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
