"use client";

import Link from "next/link";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";

const screens = [
  { name: "Login", href: "/login?screen=login" },
  { name: "Sign Up", href: "/login?screen=signup" },
  { name: "Forgot Password", href: "/login?screen=forgot" },
  { name: "Verify Method", href: "/login?screen=verify-method" },
  { name: "OTP Verification", href: "/login?screen=verify-otp" },
  { name: "Email Link Verification", href: "/login?screen=verify-link" },
  { name: "Reset Password", href: "/login?screen=reset" },
];

export default function Home() {
  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-[#f5f8f6] px-5 py-8 text-[#17241e] transition-colors dark:bg-[#08130e] dark:text-[#edf5ef] sm:px-8 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(80,169,122,0.13),transparent_38%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(38,116,77,0.2),transparent_40%)]" />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <Brand />
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="rounded-lg border border-[#d7e7dc] bg-white/70 px-3 py-2 text-xs font-semibold text-[#247b50] transition hover:border-[#8bb99c] hover:bg-white dark:border-[#244532] dark:bg-[#10251b]/70 dark:text-[#8ed3ac] dark:hover:bg-[#163225]"
          >
            Admin panel
          </Link>
          <span className="hidden text-xs font-semibold text-[#718078] dark:text-[#8a9e93] sm:inline">
            Preview theme
          </span>
          <ThemeToggle />
        </div>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-col items-center pb-12 pt-16 text-center sm:pb-16 sm:pt-20">
        <span className="mb-5 rounded-full border border-[#d7e7dc] bg-white/70 px-4 py-2 text-[11px] font-bold uppercase tracking-[1.1px] text-[#247b50] shadow-sm dark:border-[#244532] dark:bg-[#10251b]/70 dark:text-[#8ed3ac]">
          A learning community for builders
        </span>
        <h1 className="max-w-3xl font-heading text-[clamp(2.25rem,6vw,4.5rem)] font-extrabold leading-[1.08] tracking-[-0.055em]">
          Learn together.
          <span className="block text-[#247b50] dark:text-[#8ed3ac]">Build what&apos;s next.</span>
        </h1>
        <p className="mt-5 max-w-xl text-[15px] leading-7 text-[#66766e] dark:text-[#9aada2] sm:text-base">
          Skill-Verse brings students together to exchange skills, find mentors,
          and turn ideas into real projects.
        </p>
      </section>

      <section className="mx-auto w-full max-w-4xl pb-10">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[1px] text-[#247b50] dark:text-[#8ed3ac]">
              Design preview
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold tracking-tight sm:text-2xl">
              Explore the auth screens
            </h2>
          </div>
          <span className="rounded-full border border-[#d7e7dc] bg-white/70 px-3 py-1.5 text-xs font-medium text-[#718078] dark:border-[#244532] dark:bg-[#10251b]/70 dark:text-[#9aada2]">
            Under development · FYP 2025–26
          </span>
        </div>

        <nav aria-label="Authentication screen previews" className="grid gap-3 sm:grid-cols-2">
          {screens.map((screen, index) => (
            <Link
              key={screen.name}
              href={screen.href}
              className="group flex min-h-[68px] items-center justify-between gap-4 rounded-2xl border border-[#e0e9e3] bg-white/80 px-5 py-4 text-left shadow-[0_4px_18px_rgba(24,62,42,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#8bb99c] hover:shadow-[0_12px_28px_rgba(24,94,57,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#50a97a] dark:border-[#1e3428] dark:bg-[#102019]/85 dark:shadow-none dark:hover:border-[#43815d]"
            >
              <span className="flex items-center gap-4">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf4ed] text-xs font-bold text-[#247b50] dark:bg-[#1a3a2a] dark:text-[#8ed3ac]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-semibold">{screen.name}</span>
              </span>
              <span aria-hidden="true" className="text-lg text-[#91a298] transition-transform group-hover:translate-x-1 group-hover:text-[#247b50] dark:text-[#668371] dark:group-hover:text-[#8ed3ac]">
                →
              </span>
            </Link>
          ))}
        </nav>
      </section>
    </main>
  );
}