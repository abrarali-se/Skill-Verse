"use client";

import { Check, EyeOff, MessagesSquare, Quote, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";

import { formatDateTime } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { SWAP_STATUS_LABELS, type SwapAction, type SwapBoard, type SwapItem } from "@/modules/peer-to-peer/lib/swaps";

export type SwapTab = keyof SwapBoard;

/** The table's columns. Phones stack each row instead. */
export const SWAP_COLUMNS = "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,0.9fr)_10rem]";

const DOT = { success: "bg-(--success)", warning: "bg-(--warning)", neutral: "bg-(--text-subtle)", danger: "bg-(--danger)" } as const;
const TEXT = { success: "text-(--success)", warning: "text-(--warning)", neutral: "text-(--text-muted)", danger: "text-(--danger)" } as const;
const HISTORY_TONES = { pending: "warning", accepted: "success", rejected: "danger", ignored: "neutral", cancelled: "neutral" } as const;

function statusOf(item: SwapItem, tab: SwapTab) {
  const first = item.person.name.split(" ")[0];
  if (tab === "received") return { text: `${first} asked you`, tone: "warning" as const };
  if (tab === "sent") return { text: `Waiting for ${first}`, tone: "neutral" as const };
  if (tab === "active") return { text: "Swap in progress", tone: "success" as const };
  return { text: SWAP_STATUS_LABELS[item.status], tone: HISTORY_TONES[item.status] };
}

/** One request or swap: who, what is swapped, where it stands, and what you can do. */
export function SwapRow({ item, tab, onAction, onOpenPerson }: { item: SwapItem; tab: SwapTab; onAction: (item: SwapItem, action: SwapAction) => void; onOpenPerson: () => void }) {
  const first = item.person.name.split(" ")[0];
  const status = statusOf(item, tab);
  const rating = item.person.rating ? `${item.person.rating.toFixed(1)} · ${item.person.sessions} ${item.person.sessions === 1 ? "session" : "sessions"}` : "New member";

  return (
    <motion.li
      animate={{ opacity: 1, height: "auto" }}
      className={cn("grid gap-4 border-b border-(--line) px-5 py-5 last:border-0 lg:items-center lg:gap-6", SWAP_COLUMNS)}
      exit={{ opacity: 0, height: 0 }}
      initial={{ opacity: 0, height: 0 }}
      layout
      transition={{ duration: 0.22 }}
    >
      <button className="flex min-w-0 items-center gap-3 text-left" onClick={onOpenPerson} type="button">
        <PersonAvatar person={item.person} />
        <span className="grid min-w-0">
          <strong className="truncate text-[15px] hover:underline">{item.person.name}</strong>
          <small className="text-[12.5px] text-(--text-muted)">Trust score {Math.round(item.person.trust)}</small>
          <small className="text-[12.5px] text-(--text-muted)">{rating}</small>
        </span>
      </button>

      <div className="min-w-0">
        <div className="grid grid-cols-2 gap-4">
          <p className="min-w-0"><span className="block text-[12px] text-(--text-muted)">You teach</span><strong className="block truncate font-heading text-[16px] font-extrabold">{item.youTeach}</strong></p>
          <p className="min-w-0 border-l border-(--line) pl-4"><span className="block text-[12px] text-(--text-muted)">You learn</span><strong className="block truncate font-heading text-[16px] font-extrabold text-(--primary-text)">{item.youLearn}</strong></p>
        </div>
        {item.message && (
          <p className="mt-2 flex gap-1.5 text-[13px] text-(--text-muted)"><Quote className="mt-0.5 shrink-0" size={12} /><span className="line-clamp-2 wrap-anywhere">{item.message}</span></p>
        )}
        {tab === "history" && item.cancelReason && <p className="mt-2 text-[13px] text-(--text-muted)">{item.cancelledByYou ? "Your reason" : `${first}'s reason`}: {item.cancelReason}</p>}
      </div>

      <div>
        <p className={cn("flex items-center gap-2 text-[13px] font-semibold", TEXT[status.tone])}><span className={cn("size-2 rounded-full", DOT[status.tone])} /> {status.text}</p>
        <p className="mt-0.5 text-[12.5px] text-(--text-muted)">{formatDateTime(item.respondedAt ?? item.createdAt)}</p>
      </div>

      <div className="grid gap-1.5">
        {tab === "received" && (
          <>
            <Button onClick={() => onAction(item, "accept")} type="button"><Check size={15} /> Accept</Button>
            <div className="grid grid-cols-2 gap-1.5">
              <Button onClick={() => onAction(item, "reject")} size="sm" type="button" variant="outline"><X size={14} /> Decline</Button>
              <Button onClick={() => onAction(item, "ignore")} size="sm" title="Hide it without telling them" type="button" variant="ghost"><EyeOff size={14} /> Ignore</Button>
            </div>
          </>
        )}
        {tab === "sent" && <Button onClick={() => onAction(item, "cancel")} type="button" variant="outline">Withdraw</Button>}
        {tab === "active" && (
          <>
            <Button asChild><Link href={item.conversationId ? `/messages?room=${item.conversationId}` : "/messages"}><MessagesSquare size={15} /> Open chat</Link></Button>
            <button className="text-[12.5px] font-medium text-(--text-muted) hover:text-(--danger)" onClick={() => onAction(item, "cancel")} type="button">Cancel swap</button>
          </>
        )}
      </div>
    </motion.li>
  );
}
