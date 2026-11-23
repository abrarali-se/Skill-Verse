import type { LucideIcon } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

/** The big page title, with an optional line above it and actions on the right. */
export function PageTitle({ eyebrow, title, description, actions }: { eyebrow?: ReactNode; title: string; description: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[13px] font-semibold text-(--text-muted)">{eyebrow}</p>}
        <h1 className="font-heading text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] sm:text-[2.1rem]">{title}</h1>
        <p className="mt-1 text-[15px] text-(--text-muted)">{description}</p>
      </div>
      {actions && <div className="flex w-full gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
    </header>
  );
}

/** A white card with an optional title row. */
export function Panel({ title, description, action, className, children, ...props }: { title?: string; description?: string; action?: ReactNode } & ComponentProps<"section">) {
  return (
    <section className={cn("rounded-2xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-sm) sm:p-6", className)} {...props}>
      {title && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-extrabold">{title}</h2>
            {description && <p className="text-[13.5px] text-(--text-muted)">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** One number with what it means, and an icon in a soft tile. */
export function StatTile({ label, value, note, icon: Icon }: { label: string; value: ReactNode; note: string; icon: LucideIcon }) {
  return (
    <div className="rounded-2xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm) sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13.5px] font-semibold text-(--text-muted)">{label}</p>
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-(--primary-soft) text-(--on-primary-soft)"><Icon size={17} /></span>
      </div>
      <p className="mt-1 font-heading text-3xl font-extrabold tabular-nums">{value}</p>
      <p className="mt-1 text-[13px] text-(--text-muted)">{note}</p>
    </div>
  );
}

/** A soft square with the skill's short name, like "Ps" or "CSS". */
export function SkillTile({ name, size = 48 }: { name: string; size?: number }) {
  const words = name.replace(/[^\p{L}\p{N}+# ]/gu, " ").split(/\s+/).filter(Boolean);
  const short = name.length <= 4 ? name : words.length > 1 ? words.slice(0, 2).map((word) => word[0]).join("") : name.slice(0, 2);
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-xl bg-(--primary-soft) font-heading font-extrabold text-(--on-primary-soft)" style={{ height: size, width: size, fontSize: size * (short.length > 2 ? 0.3 : 0.38) }}>
      {short.length <= 4 ? short : short.slice(0, 2)}
    </span>
  );
}

/** A small rounded label. */
export function Chip({ tone = "brand", children }: { tone?: "brand" | "neutral" | "success"; children: ReactNode }) {
  const tones = { brand: "bg-(--primary-soft) text-(--on-primary-soft)", neutral: "bg-(--surface-2) text-(--text-muted)", success: "bg-(--success-soft) text-(--success)" };
  return <span className={cn("inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", tones[tone])}>{children}</span>;
}

/** The filter row: one line on wide screens, so results start high on the page. */
/** The filter row on top of a list. `sticky` keeps it under the header while the list scrolls. */
export function FilterBar({ children, sticky = false }: { children: ReactNode; sticky?: boolean }) {
  return (
    <div className={cn("mb-5 flex flex-col gap-2 rounded-2xl border border-(--line) bg-(--surface) p-2 shadow-(--shadow-sm) md:flex-row md:items-center", sticky && "sticky top-[4.25rem] z-20 shadow-(--shadow-md) sm:top-[4.75rem]")}>
      {children}
    </div>
  );
}

/** Rating that says "New" instead of 0.0 until someone has been rated. */
export function RatingText({ rating, sessions }: { rating: number; sessions: number }) {
  if (!rating) return <span className="text-[12.5px] font-semibold text-(--text-muted)">New member</span>;
  return (
    <span className="text-[12.5px] text-(--text-muted)">
      <span className="font-semibold text-(--warning)">★</span> {rating.toFixed(1)} · {sessions} {sessions === 1 ? "session" : "sessions"}
    </span>
  );
}

/*
 * Member-app versions of the common page parts, in the new design. They keep the same
 * names and props as components/app-ui/primitives, so a page switches by changing its
 * import. The admin panel keeps the originals.
 */

/** A page heading. Same as PageTitle, with the old name. */
export const PageHeader = PageTitle;

/** A white card with no padding, for lists and tables. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-2xl border border-(--line) bg-(--surface) shadow-(--shadow-sm)", className)} {...props} />;
}

/** A card's title row, with a line under it. */
export function CardHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-(--line) px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <h2 className="font-heading text-lg font-extrabold">{title}</h2>
        {description && <p className="mt-0.5 text-[13.5px] text-(--text-muted)">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

/** A number tile. Same as StatTile, with the old name and props. */
export function StatCard({ label, value, note, icon }: { label: string; value: number; note: string; icon: LucideIcon; tone?: "danger" }) {
  return <StatTile icon={icon} label={label} note={note} value={value.toLocaleString()} />;
}
