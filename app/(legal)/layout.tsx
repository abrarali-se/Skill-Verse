import Link from "next/link";

import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import "./legal.css";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg-shell">
      <header>
        <Link href="/" aria-label="Skill-Verse home"><Brand /></Link>
        <ThemeToggle />
      </header>
      <main className="sv-page">{children}</main>
    </div>
  );
}
