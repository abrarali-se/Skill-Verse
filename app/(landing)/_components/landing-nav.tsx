"use client";

import { Menu, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";

import { Brand } from "@/components/shared/brand";
import { cn } from "@/lib/utils";
import { modules, type ModuleId } from "../landing-data";
import { useLanding } from "./landing-provider";

const SPRING = { type: "spring", stiffness: 210, damping: 29 } as const;

export function LandingNav() {
  const { ready, activeModule, goToModule } = useLanding();
  const { scrollY } = useScroll();
  const [floating, setFloating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [hovered, setHovered] = useState<ModuleId | null>(null);
  const [inModules, setInModules] = useState(false);
  const [pill, setPill] = useState({ x: 0, width: 0 });
  const linkRefs = useRef(new Map<ModuleId, HTMLAnchorElement>());

  useMotionValueEvent(scrollY, "change", (value) => {
    setFloating(value > 32);
    if (value > 32) setMenuOpen(false);
  });

  useEffect(() => {
    const section = document.querySelector("#modules");
    if (!section) return;

    const observer = new IntersectionObserver(([entry]) => setInModules(entry.isIntersecting), {
      rootMargin: "-40% 0px -40% 0px",
    });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // The highlight follows the hovered tab, and otherwise marks the module on screen.
  const highlighted = hovered ?? (inModules ? activeModule : null);

  useEffect(() => {
    const link = highlighted && linkRefs.current.get(highlighted);
    if (!link) return;

    const frame = requestAnimationFrame(() => setPill({ x: link.offsetLeft, width: link.offsetWidth }));
    return () => cancelAnimationFrame(frame);
  }, [highlighted]);

  function handleModuleClick(event: MouseEvent, id: ModuleId) {
    event.preventDefault();
    setMenuOpen(false);
    goToModule(id);
  }

  return (
    <motion.header
      animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -24 }}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 sm:px-5"
      initial={false}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.div
        animate={floating ? { maxWidth: 880, y: 12 } : { maxWidth: 1280, y: 8 }}
        className={cn(
          "pointer-events-auto mx-auto flex h-15 items-center gap-3 rounded-full border pr-2 pl-4 transition-[background-color,border-color,box-shadow] duration-300 lg:pl-5",
          floating
            ? "border-(--line) bg-(--surface-glass) shadow-(--shadow-lg) backdrop-blur-xl"
            : "border-transparent bg-transparent",
        )}
        initial={false}
        transition={SPRING}
      >
        <Link aria-label="Skill-Verse home" className="shrink-0 rounded-lg" href="/">
          <Brand />
        </Link>

        <nav aria-label="Modules" className="hidden flex-1 justify-center lg:flex">
          <div className="relative flex items-center" onPointerLeave={() => setHovered(null)}>
            <motion.span
              animate={{ opacity: highlighted ? 1 : 0, x: pill.x, width: pill.width }}
              aria-hidden="true"
              className="absolute top-0 left-0 h-full rounded-full bg-(--primary-soft)"
              initial={false}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            />
            {modules.map(({ id, label }) => (
              <a
                className={cn(
                  "relative rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
                  highlighted === id ? "text-(--on-primary-soft)" : "text-(--text-muted)",
                )}
                href="#modules"
                key={id}
                onClick={(event) => handleModuleClick(event, id)}
                onPointerEnter={() => setHovered(id)}
                ref={(element) => {
                  if (element) linkRefs.current.set(id, element);
                  else linkRefs.current.delete(id);
                }}
              >
                {label}
              </a>
            ))}
          </div>
        </nav>

        <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
          <Link
            className="hidden rounded-full px-4 py-2.5 text-sm font-bold text-(--text) transition-colors duration-200 hover:bg-(--surface-2) lg:block"
            href="/login"
          >
            Login
          </Link>
          <Link
            className="hidden rounded-full bg-(--primary-solid) px-5 py-2.5 text-sm font-bold text-(--on-primary) shadow-(--shadow-primary) transition duration-200 hover:-translate-y-0.5 hover:bg-(--primary-hover) sm:block"
            href="/signup"
          >
            Sign up
          </Link>
          <button
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="grid size-11 place-items-center rounded-full border border-(--line) bg-(--surface) text-(--text) lg:hidden"
            onClick={() => setMenuOpen((value) => !value)}
            type="button"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            animate={{ opacity: 1, y: floating ? 20 : 12, scale: 1 }}
            className="pointer-events-auto mx-auto max-w-xl origin-top rounded-3xl border border-(--line) bg-(--surface) p-3 shadow-(--shadow-lg) lg:hidden"
            exit={{ opacity: 0, y: 0, scale: 0.98 }}
            initial={{ opacity: 0, y: 0, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            {modules.map(({ id, label, summary, icon: Icon }) => (
              <a
                className="flex items-center gap-3 rounded-2xl p-2.5 transition-colors hover:bg-(--surface-2)"
                href="#modules"
                key={id}
                onClick={(event) => handleModuleClick(event, id)}
              >
                <span className="grid size-10 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)">
                  <Icon size={18} />
                </span>
                <span className="grid">
                  <strong className="text-sm font-bold">{label}</strong>
                  <small className="text-xs text-(--text-muted)">{summary}</small>
                </span>
              </a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-(--line) pt-3">
              <Link
                className="rounded-full border border-(--line-strong) py-2.5 text-center text-sm font-bold"
                href="/login"
              >
                Login
              </Link>
              <Link
                className="rounded-full bg-(--primary-solid) py-2.5 text-center text-sm font-bold text-(--on-primary)"
                href="/signup"
              >
                Sign up
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
