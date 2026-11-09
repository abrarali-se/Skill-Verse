"use client";

import { Ban, Lock, MessagesSquare, Search } from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { EmptyState, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ConversationSummary } from "@/shared/chat/chat";
import { cn } from "@/lib/utils";
import { useChatInbox } from "@/shared/chat/chat-inbox";
import { PersonAvatar } from "@/modules/peer-to-peer/components/people/person-bits";
import { formatTime } from "@/shared/chat/chat-parts";
import { ChatThread } from "./chat-thread";

function listTime(value: string) {
  const date = new Date(value);
  if (date.toDateString() === new Date().toDateString()) return formatTime(value);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(date);
}

function ConversationItem({ item, active, onSelect }: { item: ConversationSummary; active: boolean; onSelect: () => void }) {
  const closed = item.state !== "open";
  const preview = item.lastMessage
    ? `${item.lastMessage.mine ? "You: " : ""}${item.lastMessage.preview}`
    : item.youTeach && item.youLearn ? `${item.youTeach} ⇄ ${item.youLearn}` : "No messages yet";

  return (
    <li>
      <button
        aria-current={active ? "true" : undefined}
        className={cn("relative flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid)", !active && "hover:bg-(--surface-2)")}
        onClick={onSelect}
        type="button"
      >
        {active && <motion.span className="absolute inset-0 rounded-lg bg-(--primary-soft)" layoutId="conversation-active" transition={{ type: "spring", stiffness: 420, damping: 38 }} />}
        <span className="relative"><PersonAvatar person={item.person} /></span>
        <span className="relative grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <strong className="truncate text-sm font-bold">{item.person.name}</strong>
            {item.lastMessage && <small className="shrink-0 text-[11.5px] text-(--text-subtle)">{listTime(item.lastMessage.at)}</small>}
          </span>
          <span className="flex items-center gap-1.5">
            {closed && (item.state.startsWith("blocked") ? <Ban className="shrink-0 text-(--text-subtle)" size={12} /> : <Lock className="shrink-0 text-(--text-subtle)" size={12} />)}
            <span className={cn("truncate text-[13px]", item.unread ? "font-semibold text-(--text)" : "text-(--text-muted)")}>{preview}</span>
          </span>
        </span>
        {item.unread > 0 && (
          <span className="relative grid h-4.5 min-w-4.5 shrink-0 place-items-center rounded-full bg-(--primary-solid) px-1 text-[10.5px] font-bold text-(--on-primary)">
            {item.unread > 99 ? "99+" : item.unread}<span className="sr-only"> unread</span>
          </span>
        )}
      </button>
    </li>
  );
}

export function MessagesView({ initialRoomId }: { initialRoomId?: string }) {
  const { conversations: data, error, reload, markRead, setOpenConversation } = useChatInbox();
  const [selectedId, setSelectedId] = useState<string | null>(initialRoomId ?? null);
  const [query, setQuery] = useState("");

  const selected = data?.find((item) => item.id === selectedId) ?? null;

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data ?? []).filter((item) => !search || `${item.person.name} ${item.youTeach ?? ""} ${item.youLearn ?? ""}`.toLowerCase().includes(search));
  }, [data, query]);

  // New messages in the open chat don't count as unread.
  useEffect(() => {
    setOpenConversation(selectedId);
    return () => setOpenConversation(null);
  }, [selectedId, setOpenConversation]);

  function select(id: string | null) {
    setSelectedId(id);
    // Keeps the open chat in the address, so a refresh or a shared link opens it again.
    window.history.replaceState(null, "", id ? `/messages?room=${id}` : "/messages");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="grid h-[calc(100svh-4rem)] grid-cols-[minmax(0,1fr)] md:grid-cols-[19rem_minmax(0,1fr)]">
        <aside className={cn("min-h-0 min-w-0 flex-col border-(--line) bg-(--surface) md:border-r", selected ? "hidden md:flex" : "flex")}>
          <header className="shrink-0 border-b border-(--line) p-3">
            <h1 className="mb-3 px-1 font-heading text-lg font-extrabold">Messages</h1>
            <span className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <Input aria-label="Search conversations" className="h-9 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Search people or skills" type="search" value={query} />
            </span>
          </header>

          {error && <ErrorNote message={error} />}
          {!data && !error && <RowsSkeleton label="Loading conversations" rows={4} />}

          <ul className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] content-start gap-0.5 overflow-x-hidden overflow-y-auto p-2">
            {visible.map((item) => (
              <ConversationItem active={item.id === selectedId} item={item} key={item.id} onSelect={() => select(item.id)} />
            ))}
            {data && data.length > 0 && visible.length === 0 && <li className="p-4 text-center text-[13px] text-(--text-muted)">No conversations match.</li>}
          </ul>

          {data && data.length === 0 && (
            <div className="grid flex-1 place-items-center p-4">
              <div className="grid justify-items-center gap-3 text-center">
                <EmptyState icon={MessagesSquare} text="A chat opens here when a swap request is accepted, by you or by them." title="No conversations yet" />
                <Button asChild size="sm"><Link href="/matches">Find matches</Link></Button>
              </div>
            </div>
          )}
        </aside>

        <div className={cn("min-h-0 min-w-0", selected ? "block" : "hidden md:block")}>
          {selected ? (
            <div className="h-full animate-in duration-200 fade-in" key={selected.id}>
              <ChatThread onBack={() => select(null)} onChanged={reload} onRead={markRead} summary={selected} />
            </div>
          ) : (
            <div className="grid h-full place-items-center p-4">
              <EmptyState
                icon={MessagesSquare}
                text={data && selectedId ? "This conversation isn't available. It may belong to another account." : "Choose a conversation to keep learning together."}
                title={data && selectedId ? "Conversation not found" : "No chat open"}
              />
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
