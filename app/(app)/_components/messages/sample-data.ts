/**
 * Example swap rooms for the Messages page until the backend exists.
 *
 * To connect it: replace fetchRooms with an API call, and replace the simulated
 * partner actions in use-swap-rooms.ts with real-time updates.
 */

export type Sender = "me" | "them" | "ai" | "system";
export type MessageStatus = "sent" | "delivered" | "seen";
export type AiVisibility = "public" | "private";
export type RoomMessageKind = "text" | "code" | "task" | "session" | "event";

export interface RoomMessage {
  id: string;
  kind: RoomMessageKind;
  sender: Sender;
  text: string;
  createdAt: string;
  imageUrl?: string;
  status?: MessageStatus;
  visibility?: AiVisibility;
  pinned?: boolean;
  taskId?: string;
  sessionId?: string;
}

/** A learning goal. `teacher` says who is teaching it, which sets its direction. */
export interface Goal {
  id: string;
  teacher: "me" | "them";
  title: string;
  done: boolean;
}

export interface PracticeTask {
  id: string;
  assignedBy: "me" | "them";
  title: string;
  done: boolean;
}

export type SessionStatus = "proposed" | "confirmed" | "completed" | "declined";

export interface SwapSession {
  id: string;
  topic: string;
  when: string;
  minutes: number;
  status: SessionStatus;
  proposedBy: "me" | "them";
  teacher: "me" | "them";
}

export interface Partner {
  name: string;
  initials: string;
  online: boolean;
  trust: number;
  rating: number;
  totalSessions: number;
}

export interface SwapRoom {
  id: string;
  /** The chat stays locked until both people accept the swap. */
  state: "request" | "active" | "ended";
  partner: Partner;
  youTeach: string;
  youLearn: string;
  intro?: string;
  unread: number;
  blocked: boolean;
  reported: boolean;
  messages: RoomMessage[];
  goals: Goal[];
  tasks: PracticeTask[];
  sessions: SwapSession[];
  review?: { stars: number; text: string };
}

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

function atHour(daysAhead: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);

  return date.toISOString();
}

const SAMPLE_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="240"><rect width="480" height="240" fill="#1e293b"/><g font-family="monospace" font-size="16"><text x="28" y="52" fill="#94a3b8">// Sample screenshot</text><text x="28" y="92" fill="#6ee7b7">function</text><text x="112" y="92" fill="#e2e8f0">Profile({ name }) {</text><text x="52" y="124" fill="#6ee7b7">return</text><text x="118" y="124" fill="#e2e8f0">&lt;h1&gt;{name}&lt;/h1&gt;;</text><text x="28" y="156" fill="#e2e8f0">}</text></g></svg>`,
)}`;

export async function fetchRooms(): Promise<SwapRoom[]> {
  return [
    {
      id: "sample-sara",
      state: "active",
      partner: { name: "Sara Ahmed", initials: "SA", online: true, trust: 72, rating: 4.8, totalSessions: 11 },
      youTeach: "React",
      youLearn: "Python",
      unread: 2,
      blocked: false,
      reported: false,
      goals: [
        { id: "g1", teacher: "me", title: "Components and JSX", done: true },
        { id: "g2", teacher: "me", title: "Props and state", done: true },
        { id: "g3", teacher: "me", title: "Hooks: useState and useEffect", done: false },
        { id: "g4", teacher: "me", title: "Build a small to-do app together", done: false },
        { id: "g5", teacher: "them", title: "Python basics and data types", done: true },
        { id: "g6", teacher: "them", title: "Functions and modules", done: false },
        { id: "g7", teacher: "them", title: "Build a small REST API", done: false },
      ],
      tasks: [
        { id: "t1", assignedBy: "me", title: "Build a Profile component that takes a name prop", done: true },
        { id: "t2", assignedBy: "them", title: "Write a function that reverses a string", done: false },
      ],
      sessions: [
        { id: "s1", topic: "Components and JSX", when: minutesAgo(6200), minutes: 60, status: "completed", proposedBy: "me", teacher: "me" },
        { id: "s2", topic: "Python basics and data types", when: minutesAgo(4400), minutes: 60, status: "completed", proposedBy: "them", teacher: "them" },
        { id: "s3", topic: "Props and state", when: minutesAgo(1600), minutes: 45, status: "completed", proposedBy: "me", teacher: "me" },
        { id: "s4", topic: "Hooks: useState and useEffect", when: atHour(1, 19), minutes: 60, status: "confirmed", proposedBy: "me", teacher: "me" },
        { id: "s5", topic: "Functions and modules", when: atHour(3, 18), minutes: 60, status: "proposed", proposedBy: "them", teacher: "them" },
      ],
      messages: [
        { id: "m1", kind: "text", sender: "them", text: "Here is the component I'm stuck on. The name doesn't show up.", imageUrl: SAMPLE_IMAGE, createdAt: minutesAgo(1560) },
        { id: "m2", kind: "code", sender: "me", text: "function Profile({ name }) {\n  return <h1>{name}</h1>;\n}\n\n// Use it like this:\n<Profile name=\"Sara\" />", createdAt: minutesAgo(1552), status: "seen", pinned: true },
        { id: "m3", kind: "text", sender: "me", text: "You need to pass name as a prop. This guide explains it well: https://react.dev/learn/passing-props-to-a-component", createdAt: minutesAgo(1551), status: "seen", pinned: true },
        { id: "m4", kind: "text", sender: "me", text: "@AI what's the difference between props and state?", createdAt: minutesAgo(1549), status: "seen", visibility: "public" },
        { id: "m5", kind: "text", sender: "ai", text: "Props are values passed into a component by its parent. State is data a component owns and can change. When either changes, React updates the screen.", createdAt: minutesAgo(1548), visibility: "public" },
        { id: "m6", kind: "task", sender: "me", text: "Build a Profile component that takes a name prop", taskId: "t1", createdAt: minutesAgo(1540), status: "seen" },
        { id: "m7", kind: "event", sender: "system", text: "Sara finished your practice task.", createdAt: minutesAgo(1300) },
        { id: "m8", kind: "event", sender: "system", text: "“Props and state” was completed.", createdAt: minutesAgo(1290) },
        { id: "m9", kind: "session", sender: "me", text: "Hooks session", sessionId: "s4", createdAt: minutesAgo(1200), status: "seen" },
        { id: "m10", kind: "task", sender: "them", text: "Write a function that reverses a string", taskId: "t2", createdAt: minutesAgo(40) },
        { id: "m11", kind: "session", sender: "them", text: "Python session", sessionId: "s5", createdAt: minutesAgo(38) },
      ],
    },
    {
      id: "sample-usman",
      state: "request",
      partner: { name: "Usman Tariq", initials: "UT", online: false, trust: 58, rating: 4.5, totalSessions: 6 },
      youTeach: "Figma",
      youLearn: "SQL",
      intro: "Hi! I saw you want to learn SQL. I can help with joins and indexing if you can teach me Figma.",
      unread: 1,
      blocked: false,
      reported: false,
      goals: [],
      tasks: [],
      sessions: [],
      messages: [],
    },
  ];
}

const PARTNER_REPLIES = ["That makes sense, thanks!", "Great, I'll try that and tell you how it goes.", "Got it. Can we go through it in our next session?"];

export const samplePartnerReply = (messageCount: number) => PARTNER_REPLIES[messageCount % PARTNER_REPLIES.length];

/** Sample next goals, standing in for the AI's suggestions. */
export function sampleAiGoals(skill: string) {
  return [`${skill} fundamentals`, `Practise ${skill} on a small example`, `Build a mini project with ${skill}`];
}

const OFF_TOPIC = /\b(weather|joke|movie|film|cricket|football|politic|election|recipe|horoscope|celebrity|lottery)\w*/i;

const SKILL_ANSWERS: [RegExp, string][] = [
  [/\breact\b|component|hook/i, "In React, split your screen into small components, and keep state in the closest shared parent. Try building one component, then pass it data with props."],
  [/\bpython\b/i, "For Python, start with variables, loops and functions, then build a small script that solves something real. Short daily practice works better than long, rare sessions."],
  [/\bsql\b|database|join/i, "In SQL, a JOIN combines rows from two tables using a related column. Start with INNER JOIN, then compare it with LEFT JOIN on a small practice table."],
  [/\bfigma\b|design/i, "In Figma, start with frames and auto layout. Recreate one simple screen from an app you like, then turn repeated parts into components."],
];

/** A sample answer. It stays on skill-learning topics and politely declines the rest. */
export function sampleAiReply(question: string) {
  const asked = question.replace(/@ai\b/gi, "").trim();

  if (!asked) return "Sure, what skill would you like help with?";
  if (OFF_TOPIC.test(asked)) return "Sorry, I can only help with skill-learning topics. Try asking about something you're learning or teaching.";

  return (
    SKILL_ANSWERS.find(([pattern]) => pattern.test(asked))?.[1] ??
    "A good next step is to break this into one small goal, practise it, then explain it to your swap partner. Teaching it back quickly shows what you still need to review."
  );
}

export function roomProgress(room: SwapRoom) {
  const done = room.goals.filter((goal) => goal.done).length;

  return { done, total: room.goals.length, percent: room.goals.length ? Math.round((done / room.goals.length) * 100) : 0 };
}

export const formatTime = (value: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));

export const formatWhen = (value: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));

export function dayLabel(value: string) {
  const date = new Date(value);
  const yesterday = new Date(Date.now() - 86_400_000);

  if (date.toDateString() === new Date().toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(date);
}
