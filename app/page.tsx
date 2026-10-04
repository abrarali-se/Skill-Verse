import Link from "next/link";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#334155] p-8 text-[#f8fafc] dark:from-[#050d09] dark:via-[#0a1610] dark:to-[#122a20]">
      {/* Theme toggle — top right */}
      <div className="absolute top-6 right-6">
        <ThemeToggle />
      </div>

      <div className="mb-8">
        <Brand light />
      </div>

      <h1 className="mb-4 text-center font-heading text-[clamp(2rem,6vw,4rem)] font-extrabold leading-tight tracking-tight">
        Welcome to Skill-Verse
      </h1>

      <p className="mb-8 max-w-[600px] text-center text-[clamp(1rem,2vw,1.25rem)] leading-relaxed text-[#cbd5e1]">
        A Unified Learning Ecosystem for IT/CS Graduates.
        <br />
        The journey begins soon — stay tuned.
      </p>

      <div className="mb-10 rounded-full border border-[#475569] bg-[rgba(15,23,42,0.4)] px-5 py-2 text-sm text-[#94a3b8]">
        🚧 Under Development · FYP 2025–26
      </div>

      <Link
        href="/login"
        className="flex min-h-[50px] items-center justify-center gap-2.5 rounded-[11px] border border-[#226f49] bg-[#247b50] px-8 text-[13px] font-bold text-white shadow-[0_8px_20px_rgba(26,102,65,0.17)] transition-all duration-150 hover:-translate-y-px hover:bg-[#1d6b44] hover:shadow-[0_10px_24px_rgba(26,102,65,0.22)]"
      >
        Manual Auth Redirect →
      </Link>
    </main>
  );
}