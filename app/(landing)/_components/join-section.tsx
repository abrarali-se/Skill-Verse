"use client";

import { ArrowRight } from "lucide-react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useRef, useState, type PointerEvent } from "react";

import { cn } from "@/lib/utils";
import { swapSkills } from "../landing-data";
import { Reveal } from "./section-heading";

function SkillPicker({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: string;
  onChange: (skill: string) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2.5 text-sm font-bold text-(--on-deep-muted)">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {swapSkills.map((skill) => {
          const selected = value === skill;

          return (
            <button
              aria-pressed={selected}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-(--on-deep) disabled:cursor-not-allowed disabled:opacity-35",
                selected
                  ? "border-(--on-deep) bg-(--on-deep) text-(--deep-2)"
                  : "border-(--deep-line) text-(--on-deep) enabled:hover:-translate-y-0.5 enabled:hover:bg-(--deep-surface)",
              )}
              disabled={skill === disabled}
              key={skill}
              onClick={() => onChange(skill)}
              type="button"
            >
              {skill}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function MatchPerson({ who, verb, skill }: { who: string; verb: string; skill: string }) {
  return (
    <div className="grid min-w-0 flex-1 justify-items-center gap-1 text-center">
      <span className="grid size-16 place-items-center rounded-full border border-(--deep-line) bg-(--deep-surface) font-heading font-extrabold sm:size-20 sm:text-lg">
        {who}
      </span>
      <small className="mt-1 text-xs text-(--on-deep-muted)">{verb}</small>
      <motion.b
        animate={{ opacity: 1, y: 0 }}
        className="font-heading font-extrabold text-(--deep-accent) sm:text-lg"
        initial={{ opacity: 0, y: 8 }}
        key={skill}
      >
        {skill}
      </motion.b>
    </div>
  );
}

function MagneticLink() {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 220, damping: 16 });
  const springY = useSpring(y, { stiffness: 220, damping: 16 });

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    x.set((event.clientX - rect.left - rect.width / 2) * 0.22);
    y.set((event.clientY - rect.top - rect.height / 2) * 0.32);
  }

  function handleLeave() {
    x.set(0);
    y.set(0);
  }

  return (
    <div className="inline-block p-3 -m-3" onPointerLeave={handleLeave} onPointerMove={handleMove}>
      <motion.div style={{ x: springX, y: springY }}>
        <Link
          className="group inline-flex h-14 items-center gap-2.5 rounded-full bg-(--on-deep) px-8 font-bold text-(--deep-2) shadow-(--shadow-lg) transition-shadow"
          href="/signup"
        >
          Create your free account
          <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" size={18} />
        </Link>
      </motion.div>
    </div>
  );
}

export function JoinSection() {
  const [teach, setTeach] = useState("React");
  const [learn, setLearn] = useState("Python");
  const panelRef = useRef<HTMLDivElement>(null);
  const glowX = useMotionValue(70);
  const glowY = useMotionValue(20);
  const glow = useMotionTemplate`radial-gradient(520px circle at ${glowX}% ${glowY}%, var(--aurora-1), transparent 70%)`;

  // Parallax: the rings drift against the panel as it scrolls past.
  const { scrollYProgress } = useScroll({ target: panelRef, offset: ["start end", "end start"] });
  const ringOne = useTransform(scrollYProgress, [0, 1], [70, -70]);
  const ringTwo = useTransform(scrollYProgress, [0, 1], [-40, 60]);

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    glowX.set(((event.clientX - rect.left) / rect.width) * 100);
    glowY.set(((event.clientY - rect.top) / rect.height) * 100);
  }

  return (
    <section aria-labelledby="join-title" className="relative px-3 pb-24 sm:px-5 sm:pb-32 lg:pb-40" id="join">
      <Reveal className="mx-auto max-w-[88rem]">
        <div
          className="relative overflow-hidden rounded-[2.5rem] bg-linear-to-br from-(--deep) to-(--deep-2) text-(--on-deep)"
          onPointerMove={handleMove}
          ref={panelRef}
        >
          <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: glow }} />
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 size-80 rounded-full border border-(--deep-line)"
            style={{ y: ringOne }}
          />
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-20 size-[26rem] rounded-full border border-(--deep-line)"
            style={{ y: ringTwo }}
          />

          <div className="relative grid items-center gap-12 p-7 sm:p-12 lg:grid-cols-2 lg:gap-16 lg:p-20">
            <div>
              <h2
                className="font-heading text-[clamp(2.2rem,5vw,4rem)] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance"
                id="join-title"
              >
                What will you trade first?
              </h2>
              <p className="mt-4 max-w-md text-lg leading-relaxed text-(--on-deep-muted)">
                Everyone knows something worth teaching. Pick two skills and see how your first swap could look.
              </p>
              <div className="mt-8">
                <MagneticLink />
              </div>
              <p className="mt-5 text-sm text-(--on-deep-muted)">
                Already a member?{" "}
                <Link className="font-bold text-(--on-deep) underline underline-offset-4" href="/login">
                  Login
                </Link>
              </p>
            </div>

            <div className="grid gap-6 rounded-[2rem] border border-(--deep-line) bg-(--deep-glass) p-5 backdrop-blur-sm sm:p-7">
              <SkillPicker disabled={learn} label="I can teach" onChange={setTeach} value={teach} />
              <SkillPicker disabled={teach} label="I want to learn" onChange={setLearn} value={learn} />

              <div className="flex items-start gap-2 border-t border-(--deep-line) pt-6">
                <MatchPerson skill={teach} verb="You teach" who="You" />
                <svg aria-hidden="true" className="mt-6 h-5 w-14 shrink-0 sm:mt-8 sm:w-24" fill="none" viewBox="0 0 96 20">
                  <motion.path
                    animate={{ pathLength: 1, opacity: 1 }}
                    className="stroke-(--deep-accent)"
                    d="M2 10 H94"
                    initial={{ pathLength: 0, opacity: 0.4 }}
                    key={`${teach}-${learn}`}
                    strokeDasharray="1 0"
                    strokeLinecap="round"
                    strokeWidth="2"
                    transition={{ duration: 0.6, ease: "easeOut" }}
                  />
                  <motion.circle
                    animate={{ cx: [4, 92, 4] }}
                    className="fill-(--on-deep)"
                    cy="10"
                    r="4"
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  />
                </svg>
                <MatchPerson skill={learn} verb="Your peer teaches" who="Peer" />
              </div>
              <p aria-live="polite" className="text-center text-[13px] text-(--on-deep-muted)">
                A full match means you each teach what the other wants to learn. This is only an example.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
