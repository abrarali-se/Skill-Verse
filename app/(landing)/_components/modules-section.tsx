"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Check } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

import { cn } from "@/lib/utils";
import { modules } from "../landing-data";
import { useLanding } from "./landing-provider";
import { modulePreviews } from "./module-previews";
import { Reveal, SectionHeading } from "./section-heading";

function ModuleDetails() {
  const { activeModule } = useLanding();
  const index = modules.findIndex((item) => item.id === activeModule);
  const details = modules[index];
  const Preview = modulePreviews[activeModule];

  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.3);
  const smoothX = useSpring(pointerX, { stiffness: 140, damping: 20 });
  const smoothY = useSpring(pointerY, { stiffness: 140, damping: 20 });
  const rotateY = useTransform(smoothX, [0, 1], [-3.5, 3.5]);
  const rotateX = useTransform(smoothY, [0, 1], [3, -3]);
  const spotX = useTransform(smoothX, [0, 1], ["0%", "100%"]);
  const spotY = useTransform(smoothY, [0, 1], ["0%", "100%"]);
  const spotlight = useMotionTemplate`radial-gradient(520px circle at ${spotX} ${spotY}, var(--glow), transparent 70%)`;

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set((event.clientX - rect.left) / rect.width);
    pointerY.set((event.clientY - rect.top) / rect.height);
  }

  function handleLeave() {
    pointerX.set(0.5);
    pointerY.set(0.5);
  }

  return (
    <div className="min-w-0 [perspective:1400px]">
      <motion.div
        aria-labelledby={`module-tab-${details.id}`}
        className="group relative h-full overflow-hidden rounded-[2rem] border border-(--line) bg-(--surface) shadow-(--shadow-lg) transition-colors duration-300 hover:border-(--primary-soft-line)"
        id="module-panel"
        onPointerLeave={handleLeave}
        onPointerMove={handleMove}
        role="tabpanel"
        style={{ rotateX, rotateY }}
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: spotlight }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 right-5 font-heading text-[8.5rem] leading-none font-extrabold text-(--surface-3) select-none sm:text-[11rem]"
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <AnimatePresence initial={false} mode="wait">
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="relative grid items-center gap-8 p-6 sm:p-9 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-10 xl:p-11"
            exit={{ opacity: 0, y: -14 }}
            initial={{ opacity: 0, y: 18 }}
            key={details.id}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <div>
              <p className="text-[13px] font-bold text-(--text-subtle)">
                Module {index + 1} of {modules.length}
              </p>
              <h3 className="mt-2 font-heading text-[clamp(1.6rem,2.6vw,2.15rem)] leading-[1.14] font-extrabold tracking-[-0.02em] text-balance">
                {details.title}
              </h3>
              <p className="mt-3.5 leading-relaxed text-(--text-muted)">{details.description}</p>
              <ul className="mt-5 grid gap-2.5">
                {details.points.map((point) => (
                  <li className="flex items-center gap-2.5 text-[14.5px] font-semibold" key={point}>
                    <span className="grid size-5.5 shrink-0 place-items-center rounded-full bg-(--primary-soft) text-(--on-primary-soft)">
                      <Check size={13} strokeWidth={3} />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                className="group/link mt-7 inline-flex items-center gap-2 font-bold text-(--primary-text)"
                href="/signup"
              >
                {details.action}
                <ArrowRight className="transition-transform duration-200 group-hover/link:translate-x-1.5" size={17} />
              </Link>
            </div>

            <Preview />
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function ModulesSection() {
  const { activeModule, setActiveModule } = useLanding();
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  // A narrow panel can change height with its module, which moves everything below.
  useEffect(() => {
    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 450);
    return () => window.clearTimeout(timer);
  }, [activeModule]);

  function handleKeyDown(event: KeyboardEvent) {
    const current = modules.findIndex((item) => item.id === activeModule);
    const forward = event.key === "ArrowDown" || event.key === "ArrowRight";
    const backward = event.key === "ArrowUp" || event.key === "ArrowLeft";
    if (!forward && !backward) return;

    event.preventDefault();
    const next = modules[(current + (forward ? 1 : -1) + modules.length) % modules.length];
    setActiveModule(next.id);
    tabRefs.current.get(next.id)?.focus();
  }

  return (
    <section aria-labelledby="modules-title" className="relative py-24 sm:py-32 lg:py-40" id="modules">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          description="One account opens all of them. Pick a module to see how it works, then try the example inside."
          eyebrow="Four ways to learn"
          id="modules-title"
          title="Choose the support that fits the skill."
        />

        <Reveal
          className="mt-12 grid gap-5 lg:mt-16 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-7"
          delay={0.1}
          id="module-explorer"
        >
          <div
            aria-label="Skill-Verse modules"
            aria-orientation="vertical"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:flex-col lg:overflow-visible"
            onKeyDown={handleKeyDown}
            role="tablist"
          >
            {modules.map(({ id, label, summary, icon: Icon }) => {
              const active = activeModule === id;

              return (
                <button
                  aria-controls="module-panel"
                  aria-selected={active}
                  className={cn(
                    "group relative flex shrink-0 items-center gap-3 rounded-2xl p-3 text-left transition-transform duration-200 hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-(--primary-solid) lg:p-4",
                    active ? "text-(--on-primary)" : "text-(--text)",
                  )}
                  id={`module-tab-${id}`}
                  key={id}
                  onClick={() => setActiveModule(id)}
                  ref={(element) => {
                    if (element) tabRefs.current.set(id, element);
                    else tabRefs.current.delete(id);
                  }}
                  role="tab"
                  tabIndex={active ? 0 : -1}
                  type="button"
                >
                  {active && (
                    <motion.span
                      className="absolute inset-0 rounded-2xl bg-(--primary-solid) shadow-(--shadow-primary)"
                      layoutId="active-module"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span
                    className={cn(
                      "relative grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-200 lg:size-11",
                      active ? "bg-(--on-primary)/18" : "bg-(--surface-3) group-hover:bg-(--primary-soft)",
                    )}
                  >
                    <Icon size={19} />
                  </span>
                  <span className="relative grid whitespace-nowrap lg:whitespace-normal">
                    <strong className="font-heading text-[15px] font-extrabold lg:text-base">{label}</strong>
                    <small
                      className={cn(
                        "hidden text-[13px] lg:block",
                        active ? "text-(--on-primary)/80" : "text-(--text-muted)",
                      )}
                    >
                      {summary}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>

          <ModuleDetails />
        </Reveal>
      </div>
    </section>
  );
}
