"use client";

import { ArrowLeftRight, ShieldCheck, Video, MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LevelMeter } from "@/modules/peer-to-peer/components/cards/card-parts";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { Chip, RatingText, SkillTile } from "@/shared/ui/page-parts";
import { inReturnText } from "./listing-parts";

/**
 * One post in Explore. The whole card opens a quick look at the post; the request
 * button is quieter (outline) so a page of cards doesn't shout.
 */
export function ExploreCard({ item, onOpen, onRequest }: { item: ExploreItem; onOpen: () => void; onRequest: () => void }) {
  const teaches = item.type === "teach";
  const FormatIcon = item.format === "chat" ? MessageSquare : Video;

  return (
    <article className="group relative flex scroll-mt-40 flex-col rounded-2xl border border-(--line) bg-(--surface) p-5 shadow-(--shadow-sm) transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-(--primary-soft-line) hover:shadow-(--shadow-md) data-[focused=true]:border-(--primary-solid) data-[focused=true]:ring-2 data-[focused=true]:ring-(--primary-solid)/30" id={`listing-${item.listingId}`}>
      <div className="flex items-center justify-between">
        <Chip tone={teaches ? "brand" : "neutral"}>{teaches ? "Teaches" : "Wants to learn"}</Chip>
        <FormatIcon aria-label={item.format === "chat" ? "Chat sessions" : "Video sessions"} className="text-(--text-subtle)" size={16} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        <SkillTile name={item.skill.name} />
        <div className="min-w-0">
          <p className="text-[12.5px] text-(--text-muted)">{item.skill.category}</p>
          <h3 className="truncate font-heading text-lg font-extrabold">
            {/* The stretched button makes the whole card open the quick look. */}
            <button className="text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-(--primary-solid)" onClick={onOpen} type="button">{item.skill.name}</button>
          </h3>
          <div className="mt-0.5 text-[12.5px]"><LevelMeter level={item.skill.level} /></div>
        </div>
      </div>

      {item.description && <p className="mt-3 line-clamp-2 text-[13.5px] text-(--text-muted)">{item.description}</p>}

      <div className="mt-4 flex items-center gap-3 border-t border-(--line) pt-4">
        <PersonAvatar person={item.person} size="sm" />
        <span className="grid min-w-0 flex-1">
          <strong className="truncate text-[14px]">{item.person.name}</strong>
          <RatingText rating={item.person.rating} sessions={item.person.sessions} />
        </span>
        <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-(--text-muted)" title="Trust Score"><ShieldCheck size={14} /> {Math.round(item.person.trust)}</span>
      </div>

      <p className="mt-3 flex items-center justify-between gap-2 text-[13px]">
        <span className="text-(--text-muted)">{teaches ? "In return" : "Can teach"}</span>
        <span className={item.exchange.length || item.openToAny ? "truncate font-semibold text-(--primary-text)" : "truncate text-(--text-subtle) italic"}>{inReturnText(item)}</span>
      </p>

      <Button className="relative z-10 mt-4 w-full" onClick={onRequest} type="button" variant="outline">
        <ArrowLeftRight size={15} /> Request swap
      </Button>
    </article>
  );
}
