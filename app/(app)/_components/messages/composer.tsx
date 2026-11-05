"use client";

import { Bot, CalendarPlus, ClipboardCheck, Code2, Eye, EyeOff, ImagePlus, Send, X, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AiVisibility, SwapRoom } from "./sample-data";
import type { OutgoingMessage } from "./use-swap-rooms";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_MESSAGE_LENGTH = 2000;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

interface ComposerProps {
  room: SwapRoom;
  aiVisibility: AiVisibility | null;
  onToggleAiVisibility: () => void;
  /** Returns false when the draft should stay, such as while the AI choice is open. */
  onSend: (message: OutgoingMessage) => boolean;
  onAssignTask: () => void;
  onSchedule: () => void;
}

function ToolButton({ icon: Icon, label, active, onClick }: { icon: LucideIcon; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-semibold transition-colors duration-150 hover:bg-(--surface-2) hover:text-(--text) focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
        active ? "bg-(--primary-soft) text-(--on-primary-soft)" : "text-(--text-muted)",
      )}
      onClick={onClick}
      title={label}
      type="button"
    >
      <Icon size={15} />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export function Composer({ room, aiVisibility, onToggleAiVisibility, onSend, onAssignTask, onSchedule }: ComposerProps) {
  const [text, setText] = useState("");
  const [isCode, setIsCode] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const createdUrls = useRef(new Set<string>());
  const suggestAi = !isCode && /(^|\s)@a?$/i.test(text);
  const canSend = Boolean(text.trim() || imageUrl);

  useEffect(() => {
    const urls = createdUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Choose a PNG, JPG, WebP or GIF image.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Images can be up to 5 MB.");
      return;
    }

    const url = URL.createObjectURL(file);
    createdUrls.current.add(url);
    setImageUrl(url);
  }

  function submit() {
    if (!canSend) return;

    if (onSend({ text: isCode ? text : text.trim(), imageUrl, isCode })) {
      setText("");
      setImageUrl(undefined);
      setIsCode(false);
      textRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  function insertAi() {
    setIsCode(false);
    setText((current) => `${current.replace(/@a?$/i, "")}${current && !/\s$|@a?$/i.test(current) ? " " : ""}@AI `);
    textRef.current?.focus();
  }

  return (
    <form className="relative shrink-0 border-t border-(--line) bg-(--surface) px-3 pt-2 pb-2.5 sm:px-4" onSubmit={handleSubmit}>
      <AnimatePresence>
        {suggestAi && (
          <motion.button
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-[calc(100%+6px)] left-4 z-10 flex w-72 max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-lg border border-(--line) bg-(--surface) p-2 text-left shadow-(--shadow-lg) transition-colors duration-150 hover:bg-(--surface-2)"
            exit={{ opacity: 0, y: 4 }}
            initial={{ opacity: 0, y: 4 }}
            onClick={insertAi}
            transition={{ duration: 0.14 }}
            type="button"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-(--primary-solid) text-(--on-primary)">
              <Bot size={16} />
            </span>
            <span className="grid min-w-0">
              <strong className="text-sm font-bold">@AI</strong>
              <small className="truncate text-xs text-(--text-muted)">Ask a question about a skill</small>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <div>
        {imageUrl && (
          <div className="mb-2 flex animate-in items-center gap-2 duration-200 fade-in">
            <span className="relative size-14 overflow-hidden rounded-lg border border-(--line)">
              <Image alt="Selected image" className="object-cover" fill sizes="56px" src={imageUrl} unoptimized />
            </span>
            <Button aria-label="Remove image" onClick={() => setImageUrl(undefined)} size="icon-sm" type="button" variant="ghost">
              <X size={15} />
            </Button>
          </div>
        )}

        <div className="flex items-end gap-1.5 rounded-xl border border-(--line-strong) bg-(--surface) p-1.5 transition duration-150 focus-within:border-(--primary-solid) focus-within:ring-4 focus-within:ring-(--glow)">
          <textarea
            aria-label={`Message ${room.partner.name}`}
            className={cn("max-h-40 min-h-8 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm [field-sizing:content] outline-none placeholder:text-(--text-subtle)", isCode && "font-mono text-[13px]")}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isCode ? "Paste or write your code" : "Explain, ask, or type @AI for help"}
            ref={textRef}
            rows={1}
            value={text}
          />
          <Button aria-label="Send message" disabled={!canSend} size="icon-sm" type="submit">
            <Send size={15} />
          </Button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-0.5">
          <input accept={ALLOWED_IMAGE_TYPES.join(",")} className="sr-only" onChange={handleFile} ref={fileRef} tabIndex={-1} type="file" />
          <ToolButton icon={ImagePlus} label="Image" onClick={() => fileRef.current?.click()} />
          <ToolButton active={isCode} icon={Code2} label="Code" onClick={() => setIsCode((value) => !value)} />
          <ToolButton icon={ClipboardCheck} label="Practice task" onClick={onAssignTask} />
          <ToolButton icon={CalendarPlus} label="Session" onClick={onSchedule} />
          <ToolButton icon={Bot} label="Ask AI" onClick={insertAi} />
          {aiVisibility && (
            <button className="ml-auto inline-flex items-center gap-1 rounded text-[11.5px] font-medium text-(--text-subtle) transition-colors duration-150 hover:text-(--text)" onClick={onToggleAiVisibility} title="Change who sees AI answers" type="button">
              {aiVisibility === "public" ? <Eye size={12} /> : <EyeOff size={12} />}
              AI answers: {aiVisibility === "public" ? "both of you" : "only you"}
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
