"use client";

import { ArrowLeftRight, Check, EyeOff, History, Inbox, MessagesSquare, Send, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { SWAP_STATUS_LABELS, type SwapBoard, type SwapItem } from "@/modules/peer-to-peer/lib/swaps";
import { cn } from "@/lib/utils";
import { PersonAvatar, TrustLine } from "@/modules/peer-to-peer/components/people/person-bits";
import { PersonDrawer } from "@/modules/peer-to-peer/components/people/person-drawer";

type Tab = keyof SwapBoard;

const TABS: { id: Tab; label: string; icon: typeof Inbox; empty: string }[] = [
  { id: "received", label: "Received", icon: Inbox, empty: "When someone wants to swap with you, it shows here." },
  { id: "sent", label: "Sent", icon: Send, empty: "Requests you send wait here until they're answered." },
  { id: "active", label: "Active", icon: ArrowLeftRight, empty: "Accepted swaps show here. Find a match to start one." },
  { id: "history", label: "History", icon: History, empty: "Declined, ignored and cancelled swaps are kept here." },
];

const STATUS_TONES = { pending: "warning", accepted: "success", rejected: "danger", ignored: "neutral", cancelled: "neutral" } as const;

function SwapCard({ item, tab, busy, onAction, onOpenPerson }: { item: SwapItem; tab: Tab; busy: boolean; onAction: (item: SwapItem, action: "accept" | "reject" | "ignore" | "cancel") => void; onOpenPerson: () => void }) {
  const first = item.person.name.split(" ")[0];

  return (
    <motion.li animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} initial={{ opacity: 0, y: 6 }} layout="position" transition={{ duration: 0.2 }}>
      <article className="rounded-xl border border-(--line) bg-(--surface) p-4 shadow-(--shadow-sm)">
        <div className="flex flex-wrap items-start gap-3">
          <button aria-label={`View ${item.person.name}`} className="rounded-lg" onClick={onOpenPerson} type="button"><PersonAvatar person={item.person} /></button>
          <span className="grid min-w-0 flex-1">
            <button className="truncate text-left text-sm font-bold hover:underline" onClick={onOpenPerson} type="button">{item.person.name}</button>
            <TrustLine person={item.person} />
          </span>
          <span className="grid justify-items-end gap-1">
            {tab === "history" && <Badge tone={STATUS_TONES[item.status]}>{SWAP_STATUS_LABELS[item.status]}</Badge>}
            <small className="text-xs text-(--text-subtle)">{formatDateTime(item.respondedAt ?? item.createdAt)}</small>
          </span>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-lg bg-(--surface-2) p-3 text-center">
          <span className="grid min-w-0"><small className="text-[11.5px] text-(--text-subtle)">You teach</small><strong className="truncate text-sm font-bold">{item.youTeach}</strong></span>
          <ArrowLeftRight className="text-(--primary-text)" size={16} />
          <span className="grid min-w-0"><small className="text-[11.5px] text-(--text-subtle)">You learn</small><strong className="truncate text-sm font-bold">{item.youLearn}</strong></span>
        </div>

        {item.message && <p className="mt-3 text-[13.5px] leading-relaxed wrap-anywhere text-(--text-muted)">&ldquo;{item.message}&rdquo;</p>}
        {tab === "history" && item.cancelReason && (
          <p className="mt-2 text-[13px] text-(--text-muted)">{item.cancelledByYou ? "Your reason" : `${first}'s reason`}: {item.cancelReason}</p>
        )}

        {tab === "received" && (
          <div className="mt-4 flex flex-wrap justify-end gap-2">
            <Button disabled={busy} onClick={() => onAction(item, "ignore")} size="sm" title="Hide it without telling them" type="button" variant="ghost"><EyeOff size={14} /> Ignore</Button>
            <Button disabled={busy} onClick={() => onAction(item, "reject")} size="sm" type="button" variant="outline"><X size={14} /> Decline</Button>
            <Button disabled={busy} onClick={() => onAction(item, "accept")} size="sm" type="button"><Check size={14} /> Accept</Button>
          </div>
        )}

        {tab === "sent" && (
          <div className="mt-4 flex items-center justify-between gap-2">
            <small className="text-xs text-(--text-muted)">Waiting for {first} to reply</small>
            <Button disabled={busy} onClick={() => onAction(item, "cancel")} size="sm" type="button" variant="outline">Withdraw</Button>
          </div>
        )}

        {tab === "active" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <Button disabled={busy} onClick={() => onAction(item, "cancel")} size="sm" type="button" variant="ghost">Cancel swap</Button>
            <Button asChild size="sm">
              <Link href={item.conversationId ? `/messages?room=${item.conversationId}` : "/messages"}><MessagesSquare size={14} /> Open chat</Link>
            </Button>
          </div>
        )}
      </article>
    </motion.li>
  );
}

export function SwapsView({ initialTab }: { initialTab?: string }) {
  const load = useCallback(() => appFetch<SwapBoard>("/api/swaps"), []);
  const { data, setData, error, loading, reload } = useApiData(load, "/api/swaps");
  const [tab, setTab] = useState<Tab>(TABS.some((item) => item.id === initialTab) ? (initialTab as Tab) : "received");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [personId, setPersonId] = useState<string | null>(null);

  async function run(item: SwapItem, action: "accept" | "reject" | "ignore" | "cancel", reason?: string) {
    setBusyId(item.id);
    try {
      await appFetch(`/api/swaps/${item.id}`, { method: "PATCH", body: { action, reason } });
      const first = item.person.name.split(" ")[0];
      const done = { accept: `You and ${first} are now swapping.`, reject: "Request declined.", ignore: "Request ignored.", cancel: item.status === "accepted" ? "Swap cancelled." : "Request withdrawn." };
      toast.success(done[action]);
      await reload();
      if (action === "accept") setTab("active");
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "That didn't work. Please try again.");
      await reload();
    } finally {
      setBusyId(null);
    }
  }

  function handleAction(item: SwapItem, action: "accept" | "reject" | "ignore" | "cancel") {
    const first = item.person.name.split(" ")[0];

    if (action === "cancel") {
      const active = item.status === "accepted";
      setConfirm({
        title: active ? `Cancel your swap with ${first}?` : `Withdraw your request to ${first}?`,
        description: active ? `${first} will be told, and the swap moves to your history.` : "They won't be able to accept it anymore.",
        confirmLabel: active ? "Cancel swap" : "Withdraw request",
        danger: true,
        reason: active ? "optional" : undefined,
        onConfirm: (reason) => run(item, "cancel", reason || undefined),
      });
      return;
    }

    if (action === "reject") {
      setConfirm({
        title: `Decline ${first}'s request?`,
        description: `${first} will be told that you declined.`,
        confirmLabel: "Decline",
        danger: true,
        onConfirm: () => run(item, "reject"),
      });
      return;
    }

    // Accept and ignore are quick, so they update the list straight away.
    setData((current) => current && { ...current, received: current.received.filter((row) => row.id !== item.id) });
    void run(item, action);
  }

  const items = data?.[tab] ?? [];
  const current = TABS.find((item) => item.id === tab)!;

  return (
    <>
      <PageHeader
        actions={
          <Button asChild variant="outline">
            <Link href="/matches">Find matches</Link>
          </Button>
        }
        description="Requests you've sent and received, and the swaps you're in."
        title="Swap requests"
      />

      <div aria-label="Swap lists" className="mb-4 flex max-w-full gap-1 overflow-x-auto border-b border-(--line) [scrollbar-width:none]" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => {
          const count = data?.[id].length ?? 0;
          const active = tab === id;

          return (
            <button
              aria-selected={active}
              className={cn("relative inline-flex h-11 shrink-0 items-center gap-2 px-3 text-sm font-semibold transition-colors duration-150", active ? "text-(--text)" : "text-(--text-muted) hover:text-(--text)")}
              key={id}
              onClick={() => setTab(id)}
              role="tab"
              type="button"
            >
              <Icon className={cn(active && "text-(--primary-text)")} size={16} />
              {label}
              {count > 0 && id !== "history" && (
                <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums", id === "received" ? "bg-(--primary-solid) text-(--on-primary)" : "bg-(--surface-3) text-(--text-muted)")}>{count}</span>
              )}
              {active && <motion.span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-(--primary-solid)" layoutId="swap-tab" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
            </button>
          );
        })}
      </div>

      {error && <ErrorNote message={error} />}
      {loading && !data && <Card><RowsSkeleton label="Loading swaps" rows={5} /></Card>}

      {data && items.length === 0 && (
        <Card><EmptyState icon={current.icon} text={current.empty} title={`No ${current.label.toLowerCase()} swaps`} /></Card>
      )}

      {items.length > 0 && (
        <ul className="grid gap-3 lg:grid-cols-2">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <SwapCard busy={busyId === item.id} item={item} key={item.id} onAction={handleAction} onOpenPerson={() => setPersonId(item.person.id)} tab={tab} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
      <PersonDrawer onClose={() => setPersonId(null)} onRequest={() => setPersonId(null)} personId={personId} />
    </>
  );
}
