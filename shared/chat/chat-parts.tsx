"use client";

import { AlertCircle, Bot, CalendarPlus, Check, CheckCheck, CheckSquare, ChevronDown, Clock3, Code2, Copy, Flag, ImagePlus, Pencil, Reply, RotateCw, Send, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { CHAT_IMAGE_TYPES, MAX_CHAT_IMAGE_BYTES, MAX_MESSAGE_LENGTH, REPORT_REASONS, type ChatMessage, type ReportReason } from "@/shared/chat/chat";
import { cn } from "@/lib/utils";

/** A message on screen. Ones you just sent carry their sending state until the server answers. */
export interface LocalMessage extends ChatMessage {
  pending?: boolean;
  failed?: boolean;
  /** Upload progress of a photo you're sending, 0 to 100. */
  progress?: number;
}

export interface Draft {
  type: "text" | "code" | "image";
  content: string;
  file?: File;
  replyToId?: string;
}

const LINK = /(https?:\/\/[^\s<]+)/gi;

export function formatTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function dayLabel(value: string) {
  const date = new Date(value);
  const yesterday = new Date(Date.now() - 86_400_000);

  if (date.toDateString() === new Date().toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: date.getFullYear() === new Date().getFullYear() ? undefined : "numeric" }).format(date);
}

/** Turns web addresses into links that open safely in a new tab. */
function renderText(text: string): ReactNode[] {
  return text.split(LINK).map((part, index) =>
    /^https?:\/\//i.test(part) ? (
      <a className="font-medium break-all text-(--primary-text) underline underline-offset-2" href={part} key={index} rel="noopener noreferrer nofollow ugc" target="_blank">
        {part}
      </a>
    ) : (
      part
    ),
  );
}

/** One tick when sent, two when it reached them, two coloured when they read it. */
function Ticks({ message }: { message: LocalMessage }) {
  if (message.failed) return <span className="inline-flex items-center gap-1 font-semibold text-(--danger)"><AlertCircle size={12} /> Not sent</span>;
  if (message.pending) return <span aria-label="Sending" className="inline-flex" title="Sending"><Clock3 size={12} /></span>;

  const label = message.readAt ? `Seen ${formatTime(message.readAt)}` : message.deliveredAt ? "Delivered" : "Sent";

  return (
    <span aria-label={label} className="inline-flex" title={label}>
      {message.readAt ? <CheckCheck className="text-(--primary-text)" size={14} /> : message.deliveredAt ? <CheckCheck size={14} /> : <Check size={14} />}
    </span>
  );
}

function CodeBlock({ source }: { source: string }) {
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-(--line) bg-(--surface-2)">
      <div className="flex items-center justify-between border-b border-(--line) px-3 py-1">
        <span className="text-xs font-semibold text-(--text-muted)">Code</span>
        <Button aria-label="Copy code" onClick={() => void copyText(source, "Code copied.")} size="icon-xs" type="button" variant="ghost">
          <Copy size={13} />
        </Button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed"><code>{source}</code></pre>
    </div>
  );
}

export async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(done);
  } catch {
    toast.error("Your browser blocked copying.");
  }
}

export type MessageAction = "reply" | "copy" | "edit" | "select" | "delete" | "report";

/** The quoted message shown above a reply. */
export interface QuoteInfo {
  id: string;
  name: string;
  preview: string;
}

interface MessageBubbleProps {
  message: LocalMessage;
  avatar: ReactNode;
  name: string;
  grouped: boolean;
  quote: QuoteInfo | null;
  canEdit: boolean;
  selecting: boolean;
  selected: boolean;
  highlighted: boolean;
  onAction: (action: MessageAction, message: LocalMessage) => void;
  onToggleSelect: (message: LocalMessage) => void;
  onOpenImage: (message: LocalMessage) => void;
  onJumpTo: (messageId: string) => void;
  onRetry: (message: LocalMessage) => void;
}

function BubbleMenu({ message, canEdit, onAction }: { message: LocalMessage; canEdit: boolean; onAction: (action: MessageAction, message: LocalMessage) => void }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !rootRef.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: globalThis.KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  const items: { action: MessageAction; label: string; icon: typeof Copy; danger?: boolean }[] = [
    { action: "reply", label: "Reply", icon: Reply },
    ...(message.type !== "image" || message.content ? [{ action: "copy" as const, label: "Copy", icon: Copy }] : []),
    ...(canEdit ? [{ action: "edit" as const, label: "Edit", icon: Pencil }] : []),
    { action: "select", label: "Select", icon: CheckSquare },
    ...(!message.mine ? [{ action: "report" as const, label: "Report", icon: Flag, danger: true }] : []),
    { action: "delete", label: "Delete", icon: Trash2, danger: true },
  ];

  return (
    <div className="relative" ref={rootRef}>
      <Button aria-expanded={open} aria-haspopup="menu" aria-label="Message options" onClick={() => setOpen((value) => !value)} size="icon-xs" title="More" type="button" variant="ghost">
        <ChevronDown size={14} />
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className={cn("absolute top-full z-30 mt-1 grid w-40 gap-0.5 rounded-lg border border-(--line) bg-(--surface) p-1 shadow-(--shadow-lg)", message.mine ? "right-0 origin-top-right" : "left-0 origin-top-left")}
            exit={{ opacity: 0, scale: 0.96 }}
            initial={{ opacity: 0, scale: 0.96 }}
            role="menu"
            transition={{ duration: 0.12 }}
          >
            {items.map(({ action, label, icon: Icon, danger }) => (
              <button
                className={cn("flex h-8 items-center gap-2.5 rounded-md px-2.5 text-left text-[13px] font-medium transition-colors duration-150", danger ? "text-(--danger) hover:bg-(--danger-soft)" : "hover:bg-(--surface-2)")}
                key={action}
                onClick={() => {
                  setOpen(false);
                  onAction(action, message);
                }}
                role="menuitem"
                type="button"
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MessageBubble({ message, avatar, name, grouped, quote, canEdit, selecting, selected, highlighted, onAction, onToggleSelect, onOpenImage, onJumpTo, onRetry }: MessageBubbleProps) {
  const { mine } = message;
  const settled = !message.pending && !message.failed && !message.deleted;
  const uploading = message.pending && message.type === "image";

  if (message.type === "system") {
    return <p className="my-1 text-center text-xs font-medium text-(--text-subtle)">{message.content}</p>;
  }

  return (
    <div
      className={cn(
        "group relative flex gap-2.5 rounded-lg px-1 py-0.5 transition-colors duration-500",
        mine && "flex-row-reverse",
        selecting && settled && "cursor-pointer hover:bg-(--surface-2)",
        selected && "bg-(--primary-soft)/60 hover:bg-(--primary-soft)/70",
        highlighted && "bg-(--warning-soft)",
      )}
      onClick={selecting && settled ? () => onToggleSelect(message) : undefined}
    >
      {selecting && (
        <span className={cn("grid size-5 shrink-0 self-center place-items-center rounded-full border-2 transition-colors duration-150", selected ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--line-strong)", !settled && "invisible")} aria-hidden>
          {selected && <Check size={12} strokeWidth={3} />}
        </span>
      )}
      {!mine && <div className="w-8 shrink-0">{!grouped && avatar}</div>}

      <div className={cn("flex max-w-[min(42rem,85%)] min-w-0 flex-col", mine ? "items-end" : "items-start", message.type === "code" && !message.deleted && "w-full", selecting && "pointer-events-none")}>
        {!grouped && !mine && <strong className="mb-0.5 text-[13px] font-bold">{name}</strong>}

        {quote && !message.deleted && (
          <button
            className={cn("mb-0.5 grid max-w-full min-w-0 rounded-lg border-l-[3px] border-(--primary-solid) bg-(--surface-2) px-2.5 py-1 text-left transition-colors duration-150 hover:bg-(--surface-3)", mine ? "self-end" : "self-start")}
            onClick={() => onJumpTo(quote.id)}
            title="Show the original message"
            type="button"
          >
            <span className="text-[11.5px] font-bold text-(--primary-text)">{quote.name}</span>
            <span className="truncate text-[12.5px] text-(--text-muted)">{quote.preview}</span>
          </button>
        )}

        {message.deleted ? (
          <p className="rounded-2xl border border-dashed border-(--line-strong) px-3.5 py-2 text-sm text-(--text-subtle) italic">{mine ? "You deleted this message" : "This message was deleted"}</p>
        ) : (
          <>
            {message.type === "image" && message.mediaUrl && (
              <button
                aria-label={uploading ? "Photo uploading" : "Open photo"}
                className="relative mb-1 block overflow-hidden rounded-xl border border-(--line) bg-(--surface-2)"
                disabled={!settled}
                onClick={() => onOpenImage(message)}
                type="button"
              >
                <Image alt={message.content || "Shared photo"} className={cn("h-auto max-h-80 w-auto max-w-[min(22rem,65vw)] object-contain transition-[filter] duration-300", uploading && "blur-[1px] brightness-75")} height={320} src={message.mediaUrl} unoptimized width={352} />
                {uploading && (
                  <span className="absolute inset-0 grid place-items-center">
                    <span className="grid place-items-center gap-1.5 rounded-xl bg-black/55 px-3 py-2 text-xs font-semibold text-white">
                      <span className="relative size-9">
                        <svg className="size-9 -rotate-90" viewBox="0 0 36 36" aria-hidden>
                          <circle cx="18" cy="18" fill="none" r="15" stroke="rgb(255 255 255 / 0.25)" strokeWidth="3" />
                          <circle cx="18" cy="18" fill="none" r="15" stroke="white" strokeDasharray={94.25} strokeDashoffset={94.25 * (1 - (message.progress ?? 0) / 100)} strokeLinecap="round" strokeWidth="3" className={cn("transition-[stroke-dashoffset] duration-200", !message.progress && "animate-pulse")} />
                        </svg>
                      </span>
                      {message.progress && message.progress < 100 ? `${message.progress}%` : "Sending"}
                    </span>
                  </span>
                )}
              </button>
            )}
            {message.type === "code" && <CodeBlock source={message.content} />}
            {message.type !== "code" && message.content && (
              <p
                className={cn(
                  "rounded-2xl px-3.5 py-2 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap",
                  mine ? "rounded-br-sm bg-(--primary-soft) text-(--text)" : "rounded-bl-sm border border-(--line) bg-(--surface)",
                  message.failed && "opacity-70",
                )}
              >
                {renderText(message.content)}
              </p>
            )}
          </>
        )}

        <span className="mt-0.5 flex items-center gap-1.5 px-1 text-[11.5px] text-(--text-subtle)">
          {message.editedAt && !message.deleted && <span>Edited ·</span>}
          {formatTime(message.createdAt)}
          {mine && !message.deleted && <Ticks message={message} />}
          {message.failed && (
            <button className="inline-flex items-center gap-1 font-semibold text-(--primary-text) hover:underline" onClick={() => onRetry(message)} type="button">
              <RotateCw size={11} /> Retry
            </button>
          )}
        </span>
      </div>

      {settled && !selecting && (
        <div className="flex shrink-0 items-center gap-0.5 self-center opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 max-md:opacity-100">
          <Button aria-label="Reply" className="max-md:hidden" onClick={() => onAction("reply", message)} size="icon-xs" title="Reply" type="button" variant="ghost">
            <Reply size={13} />
          </Button>
          <BubbleMenu canEdit={canEdit} message={message} onAction={onAction} />
        </div>
      )}
    </div>
  );
}

export function TypingRow({ avatar, name }: { avatar: ReactNode; name: string }) {
  return (
    <div className="flex animate-in items-center gap-3 px-2 py-1 duration-200 fade-in" role="status">
      <div className="w-8 shrink-0">{avatar}</div>
      <span className="flex items-center gap-2 text-[13px] text-(--text-muted)">
        {name} is typing
        <span className="flex gap-1">
          {[0, 150, 300].map((delay) => (
            <span className="size-1 animate-pulse rounded-full bg-(--text-muted)" key={delay} style={{ animationDelay: `${delay}ms` }} />
          ))}
        </span>
      </span>
    </div>
  );
}

function ToolButton({ icon: Icon, label, active, disabled, badge, onClick }: { icon: typeof Code2; label: string; active?: boolean; disabled?: boolean; badge?: string; onClick?: () => void }) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid) disabled:cursor-not-allowed disabled:opacity-60",
        active ? "bg-(--primary-soft) text-(--on-primary-soft)" : "text-(--text-muted) enabled:hover:bg-(--surface-2) enabled:hover:text-(--text)",
      )}
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon size={15} />
      <span className="hidden sm:inline">{label}</span>
      {badge && <span className="rounded bg-(--surface-3) px-1 py-px text-[10px] leading-none font-bold">{badge}</span>}
    </button>
  );
}

interface ComposerProps {
  name: string;
  onSend: (draft: Draft) => void;
  onTyping: () => void;
  onSchedule?: () => void;
  /** The message you're replying to. */
  reply: QuoteInfo | null;
  onCancelReply: () => void;
  /** The message you're editing. Give the composer a new key when this changes. */
  editing: { id: string; content: string } | null;
  onSaveEdit: (content: string) => void;
  onCancelEdit: () => void;
}

export function Composer({ name, onSend, onTyping, onSchedule, reply, onCancelReply, editing, onSaveEdit, onCancelEdit }: ComposerProps) {
  const [text, setText] = useState(editing?.content ?? "");
  const [isCode, setIsCode] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const canSend = editing ? Boolean(text.trim()) && text.trim() !== editing.content : Boolean(text.trim() || file);

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  // Replying or editing puts the cursor in the box.
  useEffect(() => {
    if (reply || editing) textRef.current?.focus();
  }, [reply, editing]);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;

    if (!CHAT_IMAGE_TYPES.includes(chosen.type)) return void toast.error("Choose a PNG, JPG, WebP or GIF image.");
    if (chosen.size > MAX_CHAT_IMAGE_BYTES) return void toast.error("Images can be up to 5 MB.");

    clearFile();
    previewRef.current = URL.createObjectURL(chosen);
    setIsCode(false);
    setFile(chosen);
    setPreview(previewRef.current);
    textRef.current?.focus();
  }

  function clearFile() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setFile(null);
    setPreview(null);
  }

  function submit() {
    if (!canSend) return;

    if (editing) {
      onSaveEdit(text.trim());
      return;
    }

    const replyToId = reply?.id;
    onSend(file ? { type: "image", content: text.trim(), file, replyToId } : { type: isCode ? "code" : "text", content: isCode ? text : text.trim(), replyToId });
    setText("");
    clearFile();
    setIsCode(false);
    textRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && (editing || reply)) {
      event.preventDefault();
      if (editing) onCancelEdit();
      else onCancelReply();
      return;
    }
    // In code mode Enter adds a line, so code keeps its shape. Ctrl or Cmd + Enter sends.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && (!isCode || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    }
  }

  const banner = editing ? { icon: Pencil, title: "Editing message", text: editing.content, cancel: onCancelEdit } : reply ? { icon: Reply, title: `Replying to ${reply.name}`, text: reply.preview, cancel: onCancelReply } : null;

  return (
    <form className="shrink-0 border-t border-(--line) bg-(--surface) px-3 pt-2 pb-2.5 sm:px-4" onSubmit={handleSubmit}>
      {banner && (
        <div className="mb-2 flex animate-in items-center gap-2.5 rounded-lg border-l-[3px] border-(--primary-solid) bg-(--surface-2) py-1.5 pr-1 pl-2.5 duration-200 fade-in slide-in-from-bottom-1">
          <banner.icon className="shrink-0 text-(--primary-text)" size={15} />
          <span className="grid min-w-0 flex-1">
            <strong className="text-[12px] font-bold text-(--primary-text)">{banner.title}</strong>
            <span className="truncate text-[12.5px] text-(--text-muted)">{banner.text}</span>
          </span>
          <Button aria-label={editing ? "Stop editing" : "Cancel reply"} onClick={banner.cancel} size="icon-xs" type="button" variant="ghost">
            <X size={14} />
          </Button>
        </div>
      )}

      {file && preview && (
        <div className="mb-2 flex animate-in items-center gap-2 duration-200 fade-in">
          <span className="relative size-14 overflow-hidden rounded-lg border border-(--line)">
            <Image alt="Selected photo" className="object-cover" fill sizes="56px" src={preview} unoptimized />
          </span>
          <span className="grid min-w-0 text-xs">
            <strong className="truncate font-semibold">{file.name}</strong>
            <span className="text-(--text-muted)">{(file.size / 1024 / 1024).toFixed(1)} MB · add a caption if you like</span>
          </span>
          <Button aria-label="Remove photo" onClick={clearFile} size="icon-sm" type="button" variant="ghost">
            <X size={15} />
          </Button>
        </div>
      )}

      <div className="flex items-end gap-1.5 rounded-xl border border-(--line-strong) bg-(--surface) p-1.5 transition duration-150 focus-within:border-(--primary-solid) focus-within:ring-4 focus-within:ring-(--glow)">
        <textarea
          aria-label={editing ? "Edit your message" : `Message ${name}`}
          className={cn("max-h-40 min-h-8 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm [field-sizing:content] outline-none placeholder:text-(--text-subtle)", isCode && "font-mono text-[13px]")}
          maxLength={MAX_MESSAGE_LENGTH}
          onChange={(event) => {
            setText(event.target.value);
            if (!editing) onTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder={file ? "Add a caption" : isCode ? "Paste or write code. Ctrl + Enter sends." : `Message ${name}`}
          ref={textRef}
          rows={1}
          value={text}
        />
        <Button aria-label={editing ? "Save edit" : "Send message"} disabled={!canSend} size="icon-sm" type="submit">
          {editing ? <Check size={15} /> : <Send size={15} />}
        </Button>
      </div>

      {!editing && (
        <div className="mt-1.5 flex flex-wrap items-center gap-0.5">
          <input accept={CHAT_IMAGE_TYPES.join(",")} className="sr-only" onChange={handleFile} ref={fileRef} tabIndex={-1} type="file" />
          <ToolButton icon={ImagePlus} label="Photo" onClick={() => fileRef.current?.click()} />
          <ToolButton active={isCode} disabled={Boolean(file)} icon={Code2} label="Code" onClick={() => setIsCode((value) => !value)} />
          {onSchedule && <ToolButton icon={CalendarPlus} label="Session" onClick={onSchedule} />}
          <ToolButton badge="Soon" disabled icon={Bot} label="Ask AI" />
          <span className="ml-auto hidden text-[11.5px] text-(--text-subtle) sm:inline">{text.length > MAX_MESSAGE_LENGTH - 200 ? `${MAX_MESSAGE_LENGTH - text.length} characters left` : "Enter to send, Shift + Enter for a new line"}</span>
        </div>
      )}
    </form>
  );
}

export function ReportForm({ name, aboutMessage, onClose, onSubmit }: { name: string; aboutMessage: boolean; onClose: () => void; onSubmit: (reason: ReportReason, details: string) => Promise<void> }) {
  const [reason, setReason] = useState<ReportReason>("harassment");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    try {
      await onSubmit(reason, details.trim());
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void handleSubmit(event)}>
      <Select label="What happened?" onChange={(value) => setReason(value as ReportReason)} options={REPORT_REASONS.map((item) => ({ value: item.value, label: item.label }))} value={reason} />
      <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
        More details (optional)
        <textarea className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal text-(--text) transition duration-150 outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)" maxLength={1000} onChange={(event) => setDetails(event.target.value)} rows={3} value={details} />
      </label>
      <p className="rounded-lg bg-(--surface-2) px-3 py-2.5 text-xs leading-relaxed text-(--text-muted)">
        {aboutMessage ? "The message is flagged for review. " : ""}A report lets an admin read this conversation to review it. Nobody else can. {name} won&apos;t be told who reported.
      </p>
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={sending} type="submit" variant="destructive">{sending ? "Sending" : "Send report"}</Button>
      </div>
    </form>
  );
}
