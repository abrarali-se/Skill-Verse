"use client";

import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect } from "react";

/** Quiet study symbols that drift at different speeds as the page scrolls. */
const SYMBOLS = [
  { glyph: "∑", left: "6%", top: "16%", size: "text-6xl", speed: 260 },
  { glyph: "</>", left: "88%", top: "12%", size: "text-4xl", speed: 420 },
  { glyph: "π", left: "93%", top: "46%", size: "text-6xl", speed: 180 },
  { glyph: "f(x)", left: "3%", top: "58%", size: "text-4xl", speed: 340 },
  { glyph: "{ }", left: "44%", top: "86%", size: "text-5xl", speed: 220 },
  { glyph: "λ", left: "74%", top: "78%", size: "text-5xl", speed: 380 },
  { glyph: "∫", left: "20%", top: "90%", size: "text-6xl", speed: 300 },
];

function Symbol({ glyph, left, top, size, speed }: (typeof SYMBOLS)[number]) {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 5000], [0, -speed]);
  const rotate = useTransform(scrollY, [0, 5000], [0, speed / 14]);

  return (
    <motion.span
      className={`absolute font-heading font-bold text-(--text) opacity-[0.045] select-none dark:opacity-[0.07] ${size}`}
      style={{ left, top, y, rotate }}
    >
      {glyph}
    </motion.span>
  );
}

/** Fixed page backdrop: a dot grid that lights up around the pointer. */
export function BackgroundField() {
  const rawX = useMotionValue(-600);
  const rawY = useMotionValue(-600);
  const x = useSpring(rawX, { stiffness: 90, damping: 22, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 90, damping: 22, mass: 0.5 });
  const mask = useMotionTemplate`radial-gradient(240px circle at ${x}px ${y}px, black, transparent)`;
  const glow = useMotionTemplate`radial-gradient(460px circle at ${x}px ${y}px, var(--glow), transparent 72%)`;
  // On a dark page a hard-edged circle stands out, so dark mode spreads the light wider and fades it out gradually.
  const darkMask = useMotionTemplate`radial-gradient(420px circle at ${x}px ${y}px, rgb(0 0 0 / 0.75), rgb(0 0 0 / 0.3) 45%, transparent 80%)`;
  const darkGlow = useMotionTemplate`radial-gradient(900px circle at ${x}px ${y}px, var(--glow), color-mix(in oklch, var(--glow) 45%, transparent) 30%, color-mix(in oklch, var(--glow) 12%, transparent) 55%, transparent 80%)`;

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const handleMove = (event: PointerEvent) => {
      rawX.set(event.clientX);
      rawY.set(event.clientY);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, [rawX, rawY]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(var(--line-strong)_1px,transparent_1px)] bg-size-[30px_30px] opacity-30" />
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(var(--primary-solid)_1.3px,transparent_1.3px)] bg-size-[30px_30px] opacity-70 dark:hidden"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      />
      <motion.div className="absolute inset-0 dark:hidden" style={{ backgroundImage: glow }} />
      <motion.div
        className="absolute inset-0 hidden bg-[radial-gradient(var(--primary-solid)_1.3px,transparent_1.3px)] bg-size-[30px_30px] opacity-55 dark:block"
        style={{ maskImage: darkMask, WebkitMaskImage: darkMask }}
      />
      <motion.div className="absolute inset-0 hidden dark:block" style={{ backgroundImage: darkGlow }} />
      {SYMBOLS.map((symbol) => (
        <Symbol key={symbol.glyph} {...symbol} />
      ))}
    </div>
  );
}
