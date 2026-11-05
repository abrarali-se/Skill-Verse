"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useApiData } from "@/lib/api-client";
import {
  fetchRooms,
  sampleAiGoals,
  sampleAiReply,
  samplePartnerReply,
  type AiVisibility,
  type Goal,
  type MessageStatus,
  type RoomMessage,
  type SwapRoom,
  type SwapSession,
} from "./sample-data";

const DESKTOP_QUERY = "(min-width: 768px)";
const DELIVERED_AFTER_MS = 500;
const SEEN_AFTER_MS = 1300;
const TYPING_AFTER_MS = 1600;
const REPLY_AFTER_MS = 3200;
const AI_REPLY_AFTER_MS = 1200;
const PARTNER_ACTS_AFTER_MS = 2800;

let nextId = 0;
const newId = (prefix: string) => `${prefix}-${Date.now()}-${nextId++}`;
const mentionsAi = (text: string) => /(^|\s)@ai\b/i.test(text);

export interface OutgoingMessage {
  text: string;
  imageUrl?: string;
  isCode?: boolean;
}

export type NewSession = Pick<SwapSession, "topic" | "when" | "minutes" | "teacher">;

/** Holds the rooms, and simulates what the backend and the partner will do later. */
export function useSwapRooms() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typing, setTyping] = useState<Record<string, "partner" | "ai" | undefined>>({});
  const selectedRef = useRef<string | null>(null);
  const timers = useRef(new Set<number>());

  const load = useCallback(async () => {
    const rooms = await fetchRooms();

    // Phones start on the list. Larger screens open the first room straight away.
    if (window.matchMedia(DESKTOP_QUERY).matches && !selectedRef.current) {
      selectedRef.current = rooms[0].id;
      setSelectedId(rooms[0].id);
      return rooms.map((room, index) => (index === 0 ? { ...room, unread: 0 } : room));
    }

    return rooms;
  }, []);

  const { data: rooms, setData, error, loading } = useApiData(load);

  useEffect(() => {
    const active = timers.current;
    return () => active.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const later = useCallback((action: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      action();
    }, delay);

    timers.current.add(timer);
  }, []);

  const update = useCallback(
    (id: string, change: (room: SwapRoom) => SwapRoom) => setData((current) => (current ?? []).map((room) => (room.id === id ? change(room) : room))),
    [setData],
  );

  const append = useCallback(
    (id: string, message: Omit<RoomMessage, "id" | "createdAt">, countUnread = false) =>
      update(id, (room) => ({
        ...room,
        unread: countUnread && selectedRef.current !== id ? room.unread + 1 : room.unread,
        messages: [...room.messages, { ...message, id: newId("m"), createdAt: new Date().toISOString() }],
      })),
    [update],
  );

  const addEvent = useCallback((id: string, text: string) => append(id, { kind: "event", sender: "system", text }), [append]);

  const setStatus = useCallback(
    (roomId: string, messageId: string, status: MessageStatus) =>
      update(roomId, (room) => ({ ...room, messages: room.messages.map((message) => (message.id === messageId ? { ...message, status } : message)) })),
    [update],
  );

  const trackDelivery = useCallback(
    (room: SwapRoom, messageId: string) => {
      later(() => setStatus(room.id, messageId, "delivered"), DELIVERED_AFTER_MS);
      if (room.partner.online) later(() => setStatus(room.id, messageId, "seen"), SEEN_AFTER_MS);
    },
    [later, setStatus],
  );

  const send = useCallback(
    (room: SwapRoom, outgoing: OutgoingMessage, visibility: AiVisibility | null) => {
      const askedAi = !outgoing.isCode && mentionsAi(outgoing.text);
      const hidden = askedAi && visibility === "private";
      const messageId = newId("m");

      update(room.id, (current) => ({
        ...current,
        messages: [
          ...current.messages,
          {
            id: messageId,
            kind: outgoing.isCode ? "code" : "text",
            sender: "me",
            text: outgoing.text,
            imageUrl: outgoing.imageUrl,
            createdAt: new Date().toISOString(),
            status: "sent",
            visibility: askedAi ? (hidden ? "private" : "public") : undefined,
          },
        ],
      }));

      if (askedAi) {
        setTyping((current) => ({ ...current, [room.id]: "ai" }));
        later(() => {
          setTyping((current) => ({ ...current, [room.id]: undefined }));
          append(room.id, { kind: "text", sender: "ai", text: sampleAiReply(outgoing.text), visibility: hidden ? "private" : "public" });
        }, AI_REPLY_AFTER_MS);
      }

      if (hidden) return;

      trackDelivery(room, messageId);

      if (!askedAi && room.partner.online) {
        later(() => setTyping((current) => ({ ...current, [room.id]: "partner" })), TYPING_AFTER_MS);
        later(() => {
          setTyping((current) => ({ ...current, [room.id]: undefined }));
          append(room.id, { kind: "text", sender: "them", text: samplePartnerReply(room.messages.length) }, true);
        }, REPLY_AFTER_MS);
      }
    },
    [append, later, trackDelivery, update],
  );

  const toggleGoal = useCallback(
    (room: SwapRoom, goal: Goal) => {
      update(room.id, (current) => ({ ...current, goals: current.goals.map((item) => (item.id === goal.id ? { ...item, done: !item.done } : item)) }));
      if (!goal.done) addEvent(room.id, `“${goal.title}” was completed.`);
    },
    [addEvent, update],
  );

  const addGoal = useCallback(
    (roomId: string, teacher: Goal["teacher"], title: string) =>
      update(roomId, (room) => ({ ...room, goals: [...room.goals, { id: newId("g"), teacher, title, done: false }] })),
    [update],
  );

  const removeGoal = useCallback(
    (roomId: string, goalId: string) => update(roomId, (room) => ({ ...room, goals: room.goals.filter((goal) => goal.id !== goalId) })),
    [update],
  );

  const suggestGoals = useCallback(
    (room: SwapRoom, teacher: Goal["teacher"]) => {
      const skill = teacher === "me" ? room.youTeach : room.youLearn;

      setTyping((current) => ({ ...current, [room.id]: "ai" }));
      later(() => {
        setTyping((current) => ({ ...current, [room.id]: undefined }));
        update(room.id, (current) => ({
          ...current,
          goals: [...current.goals, ...sampleAiGoals(skill).map((title) => ({ id: newId("g"), teacher, title, done: false }))],
        }));
        append(room.id, { kind: "text", sender: "ai", text: `I added three suggested goals for ${skill} to your plan. Edit them to fit what you both need.`, visibility: "public" });
      }, AI_REPLY_AFTER_MS);
    },
    [append, later, update],
  );

  const assignTask = useCallback(
    (room: SwapRoom, title: string) => {
      const taskId = newId("t");
      const messageId = newId("m");

      update(room.id, (current) => ({
        ...current,
        tasks: [...current.tasks, { id: taskId, assignedBy: "me", title, done: false }],
        messages: [...current.messages, { id: messageId, kind: "task", sender: "me", text: title, taskId, createdAt: new Date().toISOString(), status: "sent" }],
      }));
      trackDelivery(room, messageId);

      if (room.partner.online) {
        later(() => {
          update(room.id, (current) => ({ ...current, tasks: current.tasks.map((task) => (task.id === taskId ? { ...task, done: true } : task)) }));
          addEvent(room.id, `${room.partner.name.split(" ")[0]} finished your practice task.`);
        }, PARTNER_ACTS_AFTER_MS * 2);
      }
    },
    [addEvent, later, trackDelivery, update],
  );

  const toggleTask = useCallback(
    (roomId: string, taskId: string) => {
      update(roomId, (room) => ({ ...room, tasks: room.tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task)) }));
    },
    [update],
  );

  const setSessionStatus = useCallback(
    (roomId: string, sessionId: string, status: SwapSession["status"]) =>
      update(roomId, (room) => ({ ...room, sessions: room.sessions.map((session) => (session.id === sessionId ? { ...session, status } : session)) })),
    [update],
  );

  const scheduleSession = useCallback(
    (room: SwapRoom, details: NewSession) => {
      const sessionId = newId("s");
      const messageId = newId("m");

      update(room.id, (current) => ({
        ...current,
        sessions: [...current.sessions, { ...details, id: sessionId, status: "proposed", proposedBy: "me" }],
        messages: [...current.messages, { id: messageId, kind: "session", sender: "me", text: details.topic, sessionId, createdAt: new Date().toISOString(), status: "sent" }],
      }));
      trackDelivery(room, messageId);

      if (room.partner.online) {
        later(() => {
          setSessionStatus(room.id, sessionId, "confirmed");
          addEvent(room.id, `${room.partner.name.split(" ")[0]} accepted your session.`);
        }, PARTNER_ACTS_AFTER_MS);
      }
    },
    [addEvent, later, setSessionStatus, trackDelivery, update],
  );

  const respondToSession = useCallback(
    (roomId: string, session: SwapSession, accept: boolean) => {
      setSessionStatus(roomId, session.id, accept ? "confirmed" : "declined");
      addEvent(roomId, accept ? `You accepted the session on “${session.topic}”.` : `You declined the session on “${session.topic}”.`);
    },
    [addEvent, setSessionStatus],
  );

  /** Saves a finished call or scheduled session, which unlocks the review. */
  const completeSession = useCallback(
    (room: SwapRoom, sessionId: string | null, fallback: NewSession) => {
      if (sessionId) setSessionStatus(room.id, sessionId, "completed");
      else update(room.id, (current) => ({ ...current, sessions: [...current.sessions, { ...fallback, id: newId("s"), status: "completed", proposedBy: "me" }] }));

      addEvent(room.id, "Session completed. You can now leave a review.");
    },
    [addEvent, setSessionStatus, update],
  );

  const togglePin = useCallback(
    (roomId: string, messageId: string) =>
      update(roomId, (room) => ({ ...room, messages: room.messages.map((message) => (message.id === messageId ? { ...message, pinned: !message.pinned } : message)) })),
    [update],
  );

  const acceptRequest = useCallback(
    (room: SwapRoom) => {
      update(room.id, (current) => ({ ...current, state: "active" }));
      addEvent(room.id, "Swap accepted. Your room is open, so start by agreeing on your goals.");
    },
    [addEvent, update],
  );

  const setRoomField = useCallback(
    (roomId: string, change: Partial<Pick<SwapRoom, "state" | "blocked" | "reported" | "review">>) => update(roomId, (room) => ({ ...room, ...change })),
    [update],
  );

  const select = useCallback(
    (id: string | null) => {
      selectedRef.current = id;
      setSelectedId(id);
      if (id) update(id, (room) => ({ ...room, unread: 0 }));
    },
    [update],
  );

  const selected = useMemo(() => rooms?.find((room) => room.id === selectedId) ?? null, [rooms, selectedId]);

  return {
    rooms,
    selected,
    selectedId,
    typing: selected ? (typing[selected.id] ?? null) : null,
    error,
    loading,
    select,
    send,
    toggleGoal,
    addGoal,
    removeGoal,
    suggestGoals,
    assignTask,
    toggleTask,
    scheduleSession,
    respondToSession,
    completeSession,
    togglePin,
    acceptRequest,
    setRoomField,
    addEvent,
  };
}

export type SwapRoomsApi = ReturnType<typeof useSwapRooms>;
