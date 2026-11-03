"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Brand } from "@/components/shared/brand";
import { usePresence } from "@/components/shared/motion";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const LINKS = [
  { href: "#ways", label: "Ways to learn" },
  { href: "#how", label: "How it works" },
  { href: "#trust", label: "Trust Score" },
];

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menu = usePresence(open, 140);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="ld-nav-wrap">
      <div className="ld-nav" data-scrolled={scrolled}>
        <Link aria-label="Skill-Verse home" className="ld-nav-brand" href="/">
          <Brand />
        </Link>

        <nav aria-label="Main navigation" className="ld-nav-links">
          {LINKS.map((link) => (
            <a href={link.href} key={link.href}>{link.label}</a>
          ))}
        </nav>

        <div className="ld-nav-actions">
          <ThemeToggle />
          <Link className="ld-nav-signin" href="/login">Sign in</Link>
          <Link className="ld-btn ld-btn-primary ld-nav-join" href="/signup">Join free</Link>
          <button
            type="button"
            className="ld-nav-menu"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {menu.mounted && (
        <div className="ld-nav-sheet sv-sheet" data-state={menu.status}>
          {LINKS.map((link) => (
            <a href={link.href} key={link.href} onClick={() => setOpen(false)}>{link.label}</a>
          ))}
          <div className="ld-nav-sheet-actions">
            <Link className="ld-btn ld-btn-ghost" href="/login">Sign in</Link>
            <Link className="ld-btn ld-btn-primary" href="/signup">Join free</Link>
          </div>
        </div>
      )}
    </header>
  );
}
