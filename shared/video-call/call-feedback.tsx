"use client";

import { CheckCircle2, Clock3, RotateCcw, Star, Target } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { formatClock } from "./call-parts";
import type { CallSummary } from "./call-room";
import type { SampleSession } from "./sample-data";

const TAGS = ["Well prepared", "Clear explanations", "Patient", "On time", "Good examples", "Friendly"];
const RATING_WORDS = ["", "Poor", "Okay", "Good", "Great", "Excellent"];

/** After the call: rate the partner and mark the session done. Sample only for now. */
export function CallFeedback({ session, summary, onRejoin }: { session: SampleSession; summary: CallSummary; onRejoin: () => void }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [complete, setComplete] = useState(true);
  const [note, setNote] = useState("");
  const partnerFirst = session.partner.name.split(" ")[0];
  const goalsDone = summary.goals.filter((goal) => goal.done).length;
  const shown = hover || rating;

  function submit() {
    toast.success(complete ? "Session marked complete. Thanks for the feedback." : "Thanks for the feedback.");
    router.push("/sessions");
  }

  return (
    <div className="grid min-h-svh place-items-center bg-(--call-bg) p-5 text-(--call-text)">
      <motion.div animate={{ opacity: 1, y: 0 }} className="w-full max-w-lg rounded-3xl bg-(--call-surface) p-6 shadow-(--shadow-lg) sm:p-8" initial={{ opacity: 0, y: 16 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <p className="text-[13px] font-bold text-(--primary-text)">You left the call</p>
        <h1 className="mt-1 font-heading text-2xl font-extrabold">How did it go with {partnerFirst}?</h1>

        <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2.5 rounded-2xl bg-(--call-surface-2) p-3"><Clock3 className="text-(--call-muted)" size={17} /><span><strong className="block tabular-nums">{formatClock(summary.durationMs)}</strong><small className="text-xs text-(--call-muted)">Time in call</small></span></div>
          <div className="flex items-center gap-2.5 rounded-2xl bg-(--call-surface-2) p-3"><Target className="text-(--call-muted)" size={17} /><span><strong className="block tabular-nums">{goalsDone}/{summary.goals.length}</strong><small className="text-xs text-(--call-muted)">Goals done</small></span></div>
        </div>

        <div className="mt-6">
          <p className="text-sm font-semibold">Rate {partnerFirst}</p>
          <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((value) => (
              <button aria-label={`${value} ${value === 1 ? "star" : "stars"}`} className="transition-transform duration-150 hover:scale-110" key={value} onClick={() => setRating(value)} onMouseEnter={() => setHover(value)} type="button">
                <Star className={cn("transition-colors duration-150", value <= shown ? "fill-current text-(--warning)" : "text-(--call-line)")} size={32} />
              </button>
            ))}
            <span className="ml-2 text-sm text-(--call-muted)">{RATING_WORDS[shown]}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {TAGS.map((tag) => {
            const on = tags.includes(tag);
            return (
              <button aria-pressed={on} className={cn("rounded-full border px-3 py-1.5 text-[13px] font-semibold transition-colors duration-150", on ? "border-(--primary-solid) bg-(--primary-solid) text-(--on-primary)" : "border-(--call-line) text-(--call-muted) hover:text-(--call-text)")} key={tag} onClick={() => setTags((current) => (on ? current.filter((item) => item !== tag) : [...current, tag]))} type="button">
                {tag}
              </button>
            );
          })}
        </div>

        <div className="mt-5 grid gap-1.5">
          <Label className="text-sm font-semibold" htmlFor="call-feedback-note">Anything to add? (only {partnerFirst} sees it)</Label>
          <textarea className="w-full resize-none rounded-xl border border-(--call-line) bg-(--call-bg) p-3 text-sm outline-none placeholder:text-(--call-muted) focus:border-(--primary-solid)" id="call-feedback-note" maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="What went well, and what to try next time." rows={3} value={note} />
        </div>

        <label className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-(--call-surface-2) p-3 text-sm">
          <span className="flex items-center gap-2.5"><CheckCircle2 className="text-(--success)" size={18} /> Mark this session as complete</span>
          <Switch checked={complete} onCheckedChange={setComplete} />
        </label>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button className="border-(--call-line) bg-transparent text-(--call-text) hover:bg-(--call-surface-2)" onClick={onRejoin} type="button" variant="outline"><RotateCcw size={15} /> Rejoin</Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button className="text-(--call-muted) hover:bg-(--call-surface-2) hover:text-(--call-text)" onClick={() => router.push("/sessions")} type="button" variant="ghost">Skip</Button>
            <Button disabled={!rating} onClick={submit} type="button">Send feedback</Button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
