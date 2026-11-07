"use client";

import { generateReactHelpers } from "@uploadthing/react";
import { ArrowDown, ArrowLeft, ArrowLeftRight, Ban, Flag, Lock, MoreHorizontal, Repeat, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Modal } from "@/components/app-ui/modal";
import { ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { appFetch } from "@/lib/app-api";
import { CHAT_STATE_TEXT, toChatMessage, type ChatMessage, type ConversationDetail, type ConversationSummary, type MessageRow, type ReportReason } from "@/lib/chat";
import { createClient } from "@/lib/client";
import { cn } from "@/lib/utils";
import type { OurFileRouter } from "@/server/uploadthing";
import { useAppUser } from "../shell/app-user-context";
import { PersonAvatar } from "../swap/person-bits";
import { PersonDrawer } from "../swap/person-drawer";
import { Composer, dayLabel, MessageBubble, ReportForm, TypingRow, type Draft, type LocalMessage } from "./chat-parts";

const { useUploadThing } = generateReactHelpers<OurFileRouter>();

const GROUP_WITHIN_MS = 5 * 60 * 1000;
const AWAY_FROM_LATEST_PX = 240;
const TYPING_SEND_EVERY_MS = 2500;
const TYPING_SHOWN_FOR_MS = 4000;

/** Adds or replaces messages by id, keeping them in time order. */
function merge(current: LocalMessage[], incoming: LocalMessage[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, { ...byId.get(message.id), ...message, pending: false, failed: false }));
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

function HeaderMenu({ blocked, onProfile, onReport, onBlock }: { blocked: boolean; onProfile: () => void; onReport: () => void; onBlock: () => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const close = (event: MouseEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", escape);

    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  const items = [
    { label: "View profile", icon: UserRound, action: onProfile },
    { label: "Report", icon: Flag, action: onReport, danger: true },
    { label: blocked ? "Unblock" : "Block", icon: Ban, action: onBlock, danger: !blocked },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <Button aria-expanded={open} aria-haspopup="menu" aria-label="More options" onClick={() => setOpen((value) => !value)} size="icon-sm" title="More options" type="button" variant="ghost">
        <MoreHorizontal size={17} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div animate={{ opacity: 1, y: 0 }} className="absolute top-[calc(100%+6px)] right-0 z-30 grid w-48 gap-0.5 rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)" exit={{ opacity: 0, y: -4 }} initial={{ opacity: 0, y: -4 }} role="menu" transition={{ duration: 0.14 }}>
            {items.map(({ label, icon: Icon, action, danger }) => (
              <button
                className={cn("flex h-9 items-center gap-2.5 rounded-md px-2.5 text-left text-[13.5px] font-medium transition-colors duration-150", danger ? "text-(--danger) hover:bg-(--danger-soft)" : "hover:bg-(--surface-2)")}
                key={label}
                onClick={() => {
                  setOpen(false);
                  action();
                }}
                role="menuitem"
                type="button"
              >
                <Icon size={15} /> {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ThreadProps {
  summary: ConversationSummary;
  onBack: () => void;
  onRead: (conversationId: string) => void;
  onChanged: () => void;
}

export function ChatThread({ summary, onBack, onRead, onChanged }: ThreadProps) {
  const user = useAppUser();
  const { id, person } = summary;
  const firstName = person.name.split(" ")[0];
  const [messages, setMessages] = useState<LocalMessage[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const [away, setAway] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [report, setReport] = useState<{ message: LocalMessage | null } | null>(null);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const keepOffset = useRef<number | null>(null);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const lastTypingSent = useRef(0);
  const typingTimer = useRef<number | undefined>(undefined);
  const drafts = useRef(new Map<string, Draft>());
  const { startUpload } = useUploadThing("chatImage");

  const markRead = useCallback(() => {
    if (document.visibilityState !== "visible") return;
    void fetch(`/api/chat/${id}/receipts`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read: true }) }).catch(() => undefined);
    onRead(id);
  }, [id, onRead]);

  // First page of messages.
  useEffect(() => {
    let cancelled = false;

    appFetch<ConversationDetail>(`/api/chat/${id}`)
      .then((detail) => {
        if (cancelled) return;
        setMessages(detail.messages);
        setHasMore(detail.hasMore);
        markRead();
      })
      .catch((loadError: Error) => !cancelled && setError(loadError.message));

    return () => {
      cancelled = true;
    };
  }, [id, markRead]);

  // New messages, ticks and deletions arrive live. Typing travels on the same channel.
  useEffect(() => {
    const supabase = createClient();
    const filter = `conversation_id=eq.${id}`;
    const receive = (row: MessageRow) => {
      const message = toChatMessage(row, user.id);
      setMessages((current) => (current ? merge(current, [message]) : current));
      if (!message.mine && !message.readAt) {
        setTyping(false);
        markRead();
      }
    };

    const channel = supabase
      .channel(`chat:${id}`, { config: { broadcast: { self: false } } })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_messages", filter }, (payload) => receive(payload.new as MessageRow))
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chat_conversations", filter: `id=eq.${id}` }, () => onChanged())
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if ((payload as { userId?: string }).userId === user.id) return;
        setTyping(true);
        window.clearTimeout(typingTimer.current);
        typingTimer.current = window.setTimeout(() => setTyping(false), TYPING_SHOWN_FOR_MS);
      })
      .subscribe();

    channelRef.current = channel;
    document.addEventListener("visibilitychange", markRead);

    return () => {
      window.clearTimeout(typingTimer.current);
      document.removeEventListener("visibilitychange", markRead);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [id, user.id, markRead, onChanged]);

  // Opens at the newest message. New ones only pull you down if you were already near the bottom.
  const count = messages?.length ?? 0;
  const lastMine = messages?.at(-1)?.mine;
  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    if (keepOffset.current !== null) {
      scroller.scrollTop = scroller.scrollHeight - keepOffset.current;
      keepOffset.current = null;
      return;
    }

    if (!away || lastMine) scroller.scrollTo({ top: scroller.scrollHeight, behavior: count > 0 && scroller.scrollTop > 0 ? "smooth" : "auto" });
    // Runs when the number of messages changes, not when scrolling does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, typing]);

  function handleScroll() {
    const scroller = scrollerRef.current;
    if (scroller) setAway(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > AWAY_FROM_LATEST_PX);
  }

  async function loadOlder() {
    const oldest = messages?.find((message) => !message.pending);
    if (!oldest || loadingOlder) return;

    setLoadingOlder(true);
    try {
      const detail = await appFetch<ConversationDetail>(`/api/chat/${id}?before=${encodeURIComponent(oldest.createdAt)}`);
      const scroller = scrollerRef.current;
      if (scroller) keepOffset.current = scroller.scrollHeight - scroller.scrollTop;
      setMessages((current) => merge(current ?? [], detail.messages));
      setHasMore(detail.hasMore);
    } catch (loadError) {
      toast.error(loadError instanceof Error ? loadError.message : "Unable to load older messages.");
    } finally {
      setLoadingOlder(false);
    }
  }

  function sendTyping() {
    const now = Date.now();
    if (now - lastTypingSent.current < TYPING_SEND_EVERY_MS) return;

    lastTypingSent.current = now;
    void channelRef.current?.send({ type: "broadcast", event: "typing", payload: { userId: user.id } });
  }

  async function deliver(tempId: string, draft: Draft) {
    try {
      let mediaUrl: string | undefined;
      if (draft.file) {
        const uploaded = await startUpload([draft.file]);
        mediaUrl = uploaded?.[0]?.ufsUrl;
        if (!mediaUrl) throw new Error("The photo couldn't be uploaded.");
      }

      const saved = await appFetch<ChatMessage>(`/api/chat/${id}/messages`, { method: "POST", body: { type: draft.type, content: draft.content, mediaUrl } });
      drafts.current.delete(tempId);
      // The live connection may have delivered it already.
      setMessages((current) => merge((current ?? []).filter((message) => message.id !== tempId), [saved]));
      onChanged();
    } catch (sendError) {
      setMessages((current) => (current ?? []).map((message) => (message.id === tempId ? { ...message, pending: false, failed: true } : message)));
      toast.error(sendError instanceof Error ? sendError.message : "Your message couldn't be sent.");
      onChanged();
    }
  }

  function send(draft: Draft) {
    const tempId = `local-${crypto.randomUUID()}`;
    drafts.current.set(tempId, draft);
    lastTypingSent.current = 0;

    const optimistic: LocalMessage = {
      id: tempId,
      conversationId: id,
      mine: true,
      type: draft.type,
      content: draft.content,
      mediaUrl: draft.file ? URL.createObjectURL(draft.file) : null,
      createdAt: new Date().toISOString(),
      deliveredAt: null,
      readAt: null,
      deleted: false,
      pending: true,
    };

    setMessages((current) => [...(current ?? []), optimistic]);
    void deliver(tempId, draft);
  }

  function retry(message: LocalMessage) {
    const draft = drafts.current.get(message.id);
    if (!draft) return;

    setMessages((current) => (current ?? []).map((item) => (item.id === message.id ? { ...item, failed: false, pending: true } : item)));
    void deliver(message.id, draft);
  }

  function askDelete(message: LocalMessage) {
    setConfirm({
      title: "Delete this message?",
      description: `It's removed for you and ${firstName}. You can't undo this.`,
      confirmLabel: "Delete",
      danger: true,
      onConfirm: async () => {
        await appFetch(`/api/chat/messages/${message.id}`, { method: "DELETE" });
        setMessages((current) => (current ?? []).map((item) => (item.id === message.id ? { ...item, deleted: true, content: "", mediaUrl: null } : item)));
      },
    });
  }

  async function sendReport(reason: ReportReason, details: string) {
    try {
      await appFetch("/api/reports", { method: "POST", body: { userId: person.id, reason, description: details, conversationId: id, messageId: report?.message?.id } });
      setReport(null);
      toast.success("Your report was sent. An admin will review it.");
    } catch (reportError) {
      toast.error(reportError instanceof Error ? reportError.message : "Your report couldn't be sent.");
    }
  }

  function toggleBlock() {
    const blocked = summary.state === "blocked_by_you";

    setConfirm({
      title: blocked ? `Unblock ${person.name}?` : `Block ${person.name}?`,
      description: blocked
        ? "You'll be able to message each other again while your swap is active."
        : "Neither of you can send messages, and you won't see each other in matches. They aren't told. You can unblock at any time.",
      confirmLabel: blocked ? "Unblock" : "Block",
      danger: !blocked,
      onConfirm: async () => {
        await appFetch(`/api/people/${person.id}/block`, { method: blocked ? "DELETE" : "POST" });
        toast.success(blocked ? `${firstName} was unblocked.` : `${firstName} was blocked.`);
        onChanged();
      },
    });
  }

  const avatar = <PersonAvatar person={person} size="sm" />;
  const closedText = summary.state === "open" ? null : summary.state === "locked" && summary.lockReason ? `${CHAT_STATE_TEXT.locked} Reason: ${summary.lockReason}` : CHAT_STATE_TEXT[summary.state];

  return (
    <section aria-label={`Chat with ${person.name}`} className="relative flex h-full min-w-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-2.5 border-b border-(--line) bg-(--surface) px-3 sm:px-4">
        <Button aria-label="Back to conversations" className="md:hidden" onClick={onBack} size="icon-sm" type="button" variant="ghost">
          <ArrowLeft size={18} />
        </Button>
        <button className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-(--primary-solid)" onClick={() => setProfileOpen(true)} type="button">
          <PersonAvatar person={person} size="sm" />
          <span className="grid min-w-0">
            <strong className="truncate text-sm font-bold">{person.name}</strong>
            <small className="truncate text-[12.5px] text-(--text-muted)">
              {typing ? <span className="font-medium text-(--primary-text)">typing…</span> : person.online ? "Online" : person.headline || "Swap partner"}
            </small>
          </span>
        </button>

        {summary.youTeach && summary.youLearn && (
          <Link className="hidden shrink-0 items-center gap-2 rounded-lg border border-(--line) px-2.5 py-1.5 text-xs transition-colors duration-150 hover:bg-(--surface-2) lg:flex" href="/swaps?tab=active" title="Open this swap">
            <span className="grid"><small className="text-[10.5px] text-(--text-subtle)">You teach</small><strong className="font-semibold">{summary.youTeach}</strong></span>
            <ArrowLeftRight className="text-(--primary-text)" size={14} />
            <span className="grid"><small className="text-[10.5px] text-(--text-subtle)">You learn</small><strong className="font-semibold">{summary.youLearn}</strong></span>
          </Link>
        )}

        <HeaderMenu blocked={summary.state === "blocked_by_you"} onBlock={toggleBlock} onProfile={() => setProfileOpen(true)} onReport={() => setReport({ message: null })} />
      </header>

      {summary.youTeach && summary.youLearn && (
        <p className="flex shrink-0 items-center gap-2 border-b border-(--line) bg-(--surface) px-4 py-1.5 text-xs text-(--text-muted) lg:hidden">
          <Repeat className="shrink-0 text-(--primary-text)" size={13} />
          <span className="truncate">You teach <strong className="font-semibold text-(--text)">{summary.youTeach}</strong> · you learn <strong className="font-semibold text-(--text)">{summary.youLearn}</strong></span>
        </p>
      )}

      <div className="relative min-h-0 flex-1">
        <div aria-label="Messages" className="h-full overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-4 sm:px-4" onScroll={handleScroll} ref={scrollerRef} role="log">
          {error && <ErrorNote message={error} />}
          {!messages && !error && <RowsSkeleton label="Loading messages" rows={4} />}

          {messages && (
            <>
              {hasMore && (
                <div className="mb-3 flex justify-center">
                  <Button disabled={loadingOlder} onClick={() => void loadOlder()} size="sm" type="button" variant="outline">{loadingOlder ? "Loading" : "Load earlier messages"}</Button>
                </div>
              )}

              {messages.length === 0 && (
                <div className="mx-auto mt-6 max-w-sm animate-in rounded-xl border border-(--line) bg-(--surface) p-5 text-center duration-300 fade-in">
                  <PersonAvatar person={person} size="lg" />
                  <h2 className="mt-3 font-heading text-lg font-extrabold">Say hello to {firstName}</h2>
                  <p className="mt-1 text-sm text-(--text-muted)">Agree when you&apos;ll meet and what you&apos;ll cover first. Share links, code or photos of your notes here.</p>
                </div>
              )}

              <ul className="grid grid-cols-[minmax(0,1fr)] gap-0.5">
                <AnimatePresence initial={false}>
                  {messages.map((message, index) => {
                    const previous = messages[index - 1];
                    const showDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
                    const grouped = !showDay && previous.mine === message.mine && previous.type !== "system" && new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() < GROUP_WITHIN_MS;

                    return (
                      <motion.li animate={{ opacity: 1, y: 0 }} className={cn(!grouped && "mt-2")} initial={{ opacity: 0, y: 8 }} key={message.id} layout="position" transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
                        {showDay && (
                          <div className="my-3 flex items-center gap-3 text-[11.5px] font-medium text-(--text-subtle)">
                            <span className="h-px flex-1 bg-(--line)" />
                            {dayLabel(message.createdAt)}
                            <span className="h-px flex-1 bg-(--line)" />
                          </div>
                        )}
                        <MessageBubble
                          avatar={avatar}
                          grouped={grouped}
                          message={message}
                          name={person.name}
                          onDelete={askDelete}
                          onReport={(item) => setReport({ message: item })}
                          onRetry={retry}
                        />
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
                {typing && <li><TypingRow avatar={avatar} name={firstName} /></li>}
              </ul>
            </>
          )}
        </div>

        <AnimatePresence>
          {away && (
            <motion.button
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-(--line) bg-(--surface) px-3 py-1.5 text-xs font-semibold shadow-(--shadow-md) transition-colors duration-150 hover:bg-(--surface-2)"
              exit={{ opacity: 0, y: 6 }}
              initial={{ opacity: 0, y: 6 }}
              onClick={() => scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" })}
              transition={{ duration: 0.16 }}
              type="button"
            >
              <ArrowDown size={13} /> Latest messages
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {closedText ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-(--line) bg-(--surface) px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-(--text-muted)">
            {summary.state.startsWith("blocked") ? <Ban className="shrink-0" size={15} /> : <Lock className="shrink-0" size={15} />} {closedText}
          </span>
          {summary.state === "blocked_by_you" && <Button onClick={toggleBlock} size="sm" type="button" variant="outline">Unblock</Button>}
          {summary.state === "ended" && <Button asChild size="sm" variant="outline"><Link href="/matches">Find a new swap</Link></Button>}
        </div>
      ) : (
        <Composer name={firstName} onSend={send} onTyping={sendTyping} />
      )}

      <PersonDrawer onClose={() => setProfileOpen(false)} onRequest={() => setProfileOpen(false)} personId={profileOpen ? person.id : null} />

      <Modal description="Reports go to the Skill-Verse admin team." onClose={() => setReport(null)} open={Boolean(report)} title={report?.message ? "Report this message" : `Report ${person.name}`}>
        <ReportForm aboutMessage={Boolean(report?.message)} name={firstName} onClose={() => setReport(null)} onSubmit={sendReport} />
      </Modal>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </section>
  );
}
