"use client";

import { ArrowRight, Check } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { HeroProfileCard } from "./hero-profile-card";
import { useLanding } from "./landing-provider";

const EASE = [0.22, 1, 0.36, 1] as const;
const FACTS = ["Free to join", "One profile for everything", "Works in your browser"];

export function Hero() {
  const { ready, scrollToSection } = useLanding();

  const entrance = (delay: number) => ({
    animate: ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 },
    initial: false as const,
    transition: { duration: 0.7, delay: ready ? delay : 0, ease: EASE },
  });

  return (
    <section
      aria-labelledby="hero-title"
      className="relative flex min-h-svh items-center pt-28 pb-16 lg:pt-24 lg:pb-12"
      id="top"
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
        <div>
          <motion.p {...entrance(0)} className="text-sm font-bold text-(--primary-text)">
            For fresh IT and CS graduates
          </motion.p>

          <motion.h1
            {...entrance(0.06)}
            className="mt-4 font-heading text-[clamp(2.5rem,5vw,4.1rem)] leading-[1.04] font-extrabold tracking-[-0.04em] text-balance"
            id="hero-title"
          >
            Your degree proves the theory. <span className="text-(--primary-text)">Prove the rest.</span>
          </motion.h1>

          <motion.p {...entrance(0.14)} className="mt-5 max-w-[35rem] text-lg leading-relaxed text-(--text-muted)">
            Swap skills with peers, learn from working professionals, build real projects and practise with an AI
            tutor, all on one profile that shows what you can do.
          </motion.p>

          <motion.div {...entrance(0.22)} className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                Start learning free
                <ArrowRight className="transition-transform duration-200 group-hover/button:translate-x-1" />
              </Link>
            </Button>
            <Button onClick={() => scrollToSection("#modules")} size="lg" type="button" variant="outline">
              Explore the modules
            </Button>
          </motion.div>

          <motion.ul {...entrance(0.3)} className="mt-8 flex flex-wrap gap-x-5 gap-y-2">
            {FACTS.map((fact) => (
              <li className="flex items-center gap-1.5 text-sm font-medium text-(--text-muted)" key={fact}>
                <Check className="text-(--primary-text)" size={15} strokeWidth={2.75} />
                {fact}
              </li>
            ))}
          </motion.ul>
        </div>

        <motion.div {...entrance(0.2)}>
          <HeroProfileCard />
        </motion.div>
      </div>
    </section>
  );
}
