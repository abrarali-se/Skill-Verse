"use client";

import { ArrowLeftRight, Check, GraduationCap, Lightbulb, Sparkles } from "lucide-react";
import { type ReactNode } from "react";

import { Badge, Card } from "@/components/app-ui/primitives";
import { labelFor, listingStrength, POST_LANGUAGES, SESSION_FORMATS, SESSION_LENGTHS, SKILL_LEVELS, type SkillDetails, type SkillType } from "@/modules/peer-to-peer/lib/skills";
import { cn } from "@/lib/utils";

export function Step({ number, title, hint, children }: { number?: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t border-(--line) p-5 first:border-t-0">
      <div className="flex items-start gap-3">
        {number && <span className="grid size-6 shrink-0 place-items-center rounded-full bg-(--primary-soft) text-xs font-bold text-(--on-primary-soft)">{number}</span>}
        <div className="min-w-0">
          <h2 className="text-sm font-bold">{title}</h2>
          {hint && <p className="mt-0.5 text-[13px] text-(--text-muted)">{hint}</p>}
        </div>
      </div>
      <div className={cn(number && "sm:pl-9")}>{children}</div>
    </section>
  );
}

export function Preview({ type, skillName, category, details, exchangeNames }: { type: SkillType; skillName: string; category?: string; details: SkillDetails; exchangeNames: string[] }) {
  const teaching = type === "teach";
  const { score, tips } = listingStrength(type, details);

  return (
    <div className="grid gap-3 lg:sticky lg:top-22">
      <Card className="p-4">
        <p className="mb-3 text-xs font-semibold text-(--text-subtle)">How it appears in Explore</p>
        <div className="flex items-start justify-between gap-2">
          <span className="grid min-w-0">
            <small className="flex items-center gap-1 text-xs font-semibold text-(--text-subtle)">
              {teaching ? <Sparkles size={12} /> : <GraduationCap size={12} />} {teaching ? "Can teach" : "Wants to learn"}
            </small>
            <strong className="truncate font-heading text-[17px] font-extrabold">{skillName || "Your skill"}</strong>
            <small className="text-[12.5px] text-(--text-muted)">{category ?? "Category"}</small>
          </span>
          <Badge tone={teaching ? "primary" : "info"}>{teaching ? "Swap post" : "Request"}</Badge>
        </div>

        <div className="mt-3 rounded-lg bg-(--surface-2) p-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-(--text-subtle)"><ArrowLeftRight size={12} /> {teaching ? "Wants in return" : "Can teach in return"}</p>
          <p className="mt-1 text-[13px] font-semibold">
            {exchangeNames.length ? exchangeNames.join(", ") : details.openToAny ? "Open to anything" : <span className="font-normal text-(--text-subtle)">Not set yet</span>}
            {exchangeNames.length > 0 && details.openToAny && <span className="font-normal text-(--text-muted)">, or anything else</span>}
          </p>
        </div>

        <p className="mt-3 text-[13.5px] leading-5 wrap-anywhere text-(--text-muted)">{details.description.trim() || (teaching ? "Your description will appear here." : "Your learning goal will appear here.")}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <Badge>{labelFor(SKILL_LEVELS, details.level)}</Badge>
          <Badge>{labelFor(SESSION_LENGTHS, String(details.sessionMinutes))}</Badge>
          <Badge>{labelFor(SESSION_FORMATS, details.format)}</Badge>
          {details.languages.map((language) => <Badge key={language}>{labelFor(POST_LANGUAGES, language)}</Badge>)}
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold">Post strength</h2>
          <span className="font-heading text-lg font-extrabold tabular-nums">{score}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-(--surface-3)">
          <span className="block h-full rounded-full bg-(--primary-solid) transition-[width] duration-500 ease-smooth" style={{ width: `${score}%` }} />
        </div>
        {tips.length > 0 ? (
          <ul className="mt-3 grid gap-2">
            {tips.map((tip) => <li className="flex items-start gap-2 text-[13px] text-(--text-muted)" key={tip}><Lightbulb className="mt-0.5 shrink-0 text-(--text-subtle)" size={14} /> {tip}</li>)}
          </ul>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-[13px] text-(--text-muted)"><Check className="text-(--primary-text)" size={14} strokeWidth={3} /> Ready for matching.</p>
        )}
      </Card>
    </div>
  );
}
