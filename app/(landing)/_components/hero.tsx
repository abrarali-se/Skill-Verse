"use client";

import { ArrowDown, ArrowRight } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef } from "react";

import { useLanding } from "./landing-provider";

// Three.js is large, so it loads on its own after the page shell.
const HeroScene = dynamic(() => import("./hero-scene").then((module) => module.HeroScene), { ssr: false });

const EASE = [0.22, 1, 0.36, 1] as const;
const LINES = ["Learn it.", "Build it.", "Prove it."];

export function Hero() {
  const { ready, scrollToSection } = useLanding();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });

  // Parallax: the copy lifts away faster than the book behind it.
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -130]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const sceneY = useTransform(scrollYProgress, [0, 1], [0, 70]);

  const entrance = (delay: number) => ({
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 },
    initial: false as const,
    transition: { duration: 0.9, delay: ready ? delay : 0, ease: EASE },
  });

  return (
    <section
      aria-labelledby="hero-title"
      className="relative flex min-h-svh items-center overflow-hidden pt-28 pb-16 lg:pt-24 lg:pb-10"
      id="top"
      ref={sectionRef}
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <motion.div className="relative z-10" style={{ y: copyY, opacity: copyOpacity }}>
          <motion.p
            {...entrance(0.05)}
            className="inline-flex items-center gap-2 rounded-full border border-(--primary-soft-line) bg-(--primary-soft) px-3.5 py-1.5 text-[13px] font-bold text-(--on-primary-soft)"
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-(--primary-solid)" />
            One profile for IT and CS graduates
          </motion.p>

          <h1
            className="mt-6 font-heading text-[clamp(3.1rem,7.4vw,5.9rem)] leading-[1.02] font-extrabold tracking-[-0.04em]"
            id="hero-title"
          >
            {LINES.map((line, index) => (
              <span className="block overflow-hidden pb-[0.08em]" key={line}>
                <motion.span
                  animate={ready ? { y: 0 } : { y: "112%" }}
                  className={index === 2 ? "block text-(--primary-text)" : "block"}
                  initial={false}
                  transition={{ duration: 1, delay: ready ? 0.1 + index * 0.1 : 0, ease: EASE }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p {...entrance(0.45)} className="mt-6 max-w-[34rem] text-lg leading-relaxed text-(--text-muted)">
            A degree proves the theory. Skill-Verse helps you prove the rest: swap skills with peers, learn from working
            professionals, build real projects and practise with an AI tutor.
          </motion.p>

          <motion.div {...entrance(0.55)} className="mt-8 flex flex-wrap gap-3">
            <Link
              className="group inline-flex h-13 items-center gap-2 rounded-full bg-(--primary-solid) px-7 font-bold text-(--on-primary) shadow-(--shadow-primary) transition duration-200 hover:-translate-y-0.5 hover:bg-(--primary-hover)"
              href="/signup"
            >
              Start learning free
              <ArrowRight className="transition-transform duration-200 group-hover:translate-x-1" size={18} />
            </Link>
            <button
              className="inline-flex h-13 items-center gap-2 rounded-full border border-(--line-strong) bg-(--surface-glass) px-7 font-bold text-(--text) backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-(--surface-2)"
              onClick={() => scrollToSection("#modules")}
              type="button"
            >
              Explore the modules
            </button>
          </motion.div>
        </motion.div>

        <motion.div className="relative h-[clamp(340px,52vw,420px)] lg:h-[min(76svh,640px)]" style={{ y: sceneY }}>
          <HeroScene />
        </motion.div>
      </div>

      <motion.button
        {...entrance(0.9)}
        aria-label="Scroll to the modules"
        className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[13px] font-semibold text-(--text-subtle) lg:flex"
        onClick={() => scrollToSection("#modules")}
        type="button"
      >
        <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}>
          <ArrowDown size={15} />
        </motion.span>
        Scroll to explore
      </motion.button>
    </section>
  );
}
