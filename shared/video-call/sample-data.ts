/**
 * SAMPLE DATA for the Sessions page and the video call, until their backend is built.
 * Times are made relative to "now", so the page always has something upcoming and something live.
 */

export type SessionStatus = "confirmed" | "proposed" | "completed" | "cancelled" | "missed";

export interface SamplePartner {
  id: string;
  name: string;
  username: string;
  initials: string;
  headline: string;
  online: boolean;
}

export interface SampleSession {
  id: string;
  topic: string;
  skill: string;
  partner: SamplePartner;
  startsAt: string;
  minutes: number;
  /** True when you're the one teaching in this session. */
  youTeach: boolean;
  status: SessionStatus;
  proposedByMe: boolean;
  goals: { title: string; done: boolean }[];
  note: string;
  /** Your rating of the partner, for past sessions. */
  rating?: number;
  cancelReason?: string;
}

export const SAMPLE_PARTNERS: SamplePartner[] = [
  { id: "p-hamza", name: "Hamza Raza", username: "hamza_raza", initials: "HR", headline: "Backend developer · Django", online: true },
  { id: "p-sara", name: "Sara Khan", username: "sara_khan", initials: "SK", headline: "UI designer learning React", online: false },
  { id: "p-usman", name: "Usman Tariq", username: "usman_t", initials: "UT", headline: "Data analyst · SQL and Python", online: true },
];

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Rounds to a clean 5 minutes, the way people book. */
const at = (time: number) => new Date(Math.round(time / (5 * MINUTE)) * 5 * MINUTE).toISOString();

export function makeSampleSessions(now: number): SampleSession[] {
  const [hamza, sara, usman] = SAMPLE_PARTNERS;
  return [
    {
      id: "s-live",
      topic: "React hooks and state",
      skill: "React",
      partner: hamza,
      startsAt: at(now + 5 * MINUTE),
      minutes: 60,
      youTeach: true,
      status: "confirmed",
      proposedByMe: true,
      goals: [
        { title: "useState and useEffect basics", done: true },
        { title: "Build a small todo app together", done: false },
        { title: "Custom hooks", done: false },
      ],
      note: "Hamza has a Django API ready, so we can fetch real data.",
    },
    {
      id: "s-django",
      topic: "Django REST framework intro",
      skill: "Django",
      partner: hamza,
      startsAt: at(now + DAY + 3 * HOUR),
      minutes: 45,
      youTeach: false,
      status: "confirmed",
      proposedByMe: false,
      goals: [
        { title: "Serializers and views", done: false },
        { title: "Token authentication", done: false },
      ],
      note: "",
    },
    {
      id: "s-figma",
      topic: "Figma to React components",
      skill: "Figma",
      partner: sara,
      startsAt: at(now + 2 * DAY + 5 * HOUR),
      minutes: 60,
      youTeach: false,
      status: "proposed",
      proposedByMe: false,
      goals: [{ title: "Auto layout and variants", done: false }],
      note: "Sara suggested this time. Accept or suggest another.",
    },
    {
      id: "s-sql",
      topic: "SQL joins and window functions",
      skill: "SQL",
      partner: usman,
      startsAt: at(now + 4 * DAY + 2 * HOUR),
      minutes: 90,
      youTeach: false,
      status: "proposed",
      proposedByMe: true,
      goals: [
        { title: "Inner, left and full joins", done: false },
        { title: "ROW_NUMBER and RANK", done: false },
      ],
      note: "",
    },
    {
      id: "s-past-1",
      topic: "JavaScript promises",
      skill: "React",
      partner: hamza,
      startsAt: at(now - 2 * DAY - 2 * HOUR),
      minutes: 60,
      youTeach: true,
      status: "completed",
      proposedByMe: true,
      goals: [
        { title: "Promise chains", done: true },
        { title: "async and await", done: true },
      ],
      note: "Went well. Next time: error handling.",
      rating: 5,
    },
    {
      id: "s-past-2",
      topic: "Python data cleaning with pandas",
      skill: "Python",
      partner: usman,
      startsAt: at(now - 5 * DAY - 4 * HOUR),
      minutes: 45,
      youTeach: false,
      status: "completed",
      proposedByMe: false,
      goals: [{ title: "Missing values and dtypes", done: true }],
      note: "",
      rating: 4,
    },
    {
      id: "s-missed",
      topic: "Design systems basics",
      skill: "Figma",
      partner: sara,
      startsAt: at(now - 7 * DAY),
      minutes: 30,
      youTeach: false,
      status: "missed",
      proposedByMe: true,
      goals: [],
      note: "",
    },
    {
      id: "s-cancelled",
      topic: "Git branching workflow",
      skill: "Git",
      partner: usman,
      startsAt: at(now + 3 * DAY),
      minutes: 30,
      youTeach: true,
      status: "cancelled",
      proposedByMe: false,
      goals: [],
      note: "",
      cancelReason: "Exam week, will rebook after.",
    },
  ];
}

/** The session a call room is for. Unknown ids get a generic practice session. */
export function sampleCallSession(id: string, now: number): SampleSession {
  return (
    makeSampleSessions(now).find((session) => session.id === id) ?? {
      id,
      topic: "Practice session",
      skill: "Skill swap",
      partner: SAMPLE_PARTNERS[0],
      startsAt: new Date(now).toISOString(),
      minutes: 45,
      youTeach: true,
      status: "confirmed",
      proposedByMe: true,
      goals: [{ title: "Agree on goals for the swap", done: false }],
      note: "",
    }
  );
}

/** Lines the sample call shows as live captions. */
export const SAMPLE_CAPTIONS = [
  "So useEffect runs after the component renders.",
  "Right, and the array at the end controls when it runs again.",
  "If you leave it empty, it only runs once.",
  "Let's try fetching from your Django endpoint now.",
];

export const SAMPLE_CHAT = [
  { id: "c1", mine: false, text: "Hi! Can you see my screen okay?", at: -6 },
  { id: "c2", mine: true, text: "Yes, all clear.", at: -5 },
  { id: "c3", mine: false, text: "Here's the repo: https://github.com/example/todo-api", at: -2 },
];
