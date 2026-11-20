"use client";

import { CalendarPlus } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { Select } from "@/components/app-ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MEETING_LENGTHS } from "@/modules/peer-to-peer/lib/swap-room";
import { type SessionItem, type SessionPartner } from "@/shared/video-call/types";
import { first, lengthText, startOf } from "./session-helpers";

export interface ScheduleValues {
  conversationId: string;
  teacher: "me" | "them";
  topic: string;
  startsAt: string;
  minutes: number;
  note: string;
}

/** Propose a session in one of your swaps, or a new time for an existing one. */
export function ScheduleForm({ partners, initial, onClose, onSubmit }: { partners: SessionPartner[]; initial: SessionItem | null; onClose: () => void; onSubmit: (values: ScheduleValues) => Promise<void> }) {
  const [start] = useState(() => new Date(initial ? Math.max(startOf(initial), Date.now() + 86_400_000) : Date.now() + 86_400_000));
  const pad = (value: number) => String(value).padStart(2, "0");
  const [conversationId, setConversationId] = useState(initial?.conversationId ?? partners[0]?.conversationId ?? "");
  const [teacher, setTeacher] = useState<"me" | "them">(initial ? (initial.youTeach ? "me" : "them") : "me");
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [date, setDate] = useState(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
  const [time, setTime] = useState(initial ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : "19:00");
  const [minutes, setMinutes] = useState(String(initial?.minutes ?? 60));
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const partner = partners.find((item) => item.conversationId === conversationId);
  const partnerFirst = partner ? first(partner.person.name) : "them";

  async function submit(event: FormEvent) {
    event.preventDefault();
    const when = new Date(`${date}T${time}`);
    if (!conversationId) return setError("Choose who the session is with.");
    if (!topic.trim()) return setError("Add a topic, so your partner knows what to prepare.");
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now()) return setError("Choose a time in the future.");
    setSaving(true);
    setError("");
    try {
      await onSubmit({ conversationId, teacher, topic: topic.trim(), startsAt: when.toISOString(), minutes: Number(minutes), note: note.trim() });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "The session couldn't be proposed.");
    } finally {
      setSaving(false);
    }
  }

  if (!partners.length && !initial) {
    return (
      <div className="grid gap-4">
        <p className="text-sm text-(--text-muted)">Sessions are planned inside a swap. Find a match and start a swap first.</p>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} type="button" variant="outline">Close</Button>
          <Button asChild><Link href="/matches">Find matches</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
      {error && <p className="rounded-lg bg-(--danger-soft) px-3 py-2 text-[13px] text-(--danger)">{error}</p>}
      {!initial && <Select label="Swap partner" onChange={setConversationId} options={partners.map((item) => ({ value: item.conversationId, label: `${item.person.name}${item.youTeach && item.youLearn ? ` · ${item.youTeach} ⇄ ${item.youLearn}` : ""}` }))} value={conversationId} />}
      <Select label="Who teaches" onChange={(value) => setTeacher(value as "me" | "them")} options={[{ value: "me", label: "I teach" }, { value: "them", label: `${partnerFirst} teaches` }]} value={teacher} />
      <div className="grid gap-1.5">
        <Label htmlFor="schedule-topic">Topic</Label>
        <Input id="schedule-topic" maxLength={120} onChange={(event) => setTopic(event.target.value)} placeholder="For example: React hooks" value={topic} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5"><Label htmlFor="schedule-date">Date</Label><Input id="schedule-date" onChange={(event) => setDate(event.target.value)} type="date" value={date} /></div>
        <div className="grid gap-1.5"><Label htmlFor="schedule-time">Time</Label><Input id="schedule-time" onChange={(event) => setTime(event.target.value)} type="time" value={time} /></div>
      </div>
      <Select label="Length" onChange={setMinutes} options={MEETING_LENGTHS.map((value) => ({ value: String(value), label: lengthText(value) }))} value={minutes} />
      <div className="grid gap-1.5">
        <Label htmlFor="schedule-note">Note (optional)</Label>
        <Input id="schedule-note" maxLength={500} onChange={(event) => setNote(event.target.value)} placeholder="What to prepare" value={note} />
      </div>
      {initial && <p className="text-xs text-(--text-muted)">The current time is cancelled once the new one is sent.</p>}
      <div className="flex justify-end gap-2">
        <Button onClick={onClose} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving} type="submit"><CalendarPlus size={15} /> {initial ? "Propose new time" : "Send proposal"}</Button>
      </div>
    </form>
  );
}
