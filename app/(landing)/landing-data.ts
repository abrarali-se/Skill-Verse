import { BookOpen, Compass, Handshake, Layers3, Sparkles, UserRoundCheck, type LucideIcon } from "lucide-react";

export const swapSkills = ["React", "Python", "UI Design", "Java", "Figma", "Data Science", "English", "Video Editing"];

export const steps: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: "Tell us what you know",
    description: "List the skills you can teach and the ones you want to learn. That is your whole profile to start.",
    icon: UserRoundCheck,
  },
  {
    title: "Pick how you want to learn",
    description: "Swap with a peer, follow a mentor, join a project or practise with AI. Mix them however you like.",
    icon: Compass,
  },
  {
    title: "Build real proof",
    description: "Every session and project adds to one Trust Score that follows you across the platform.",
    icon: Handshake,
  },
];

export type WayId = "swap" | "mentor" | "build" | "ai";

export const ways: { id: WayId; label: string; title: string; description: string; points: string[]; icon: LucideIcon }[] = [
  {
    id: "swap",
    label: "Skill swap",
    title: "Teach what you know. Learn what you need. No fees.",
    description: "Get matched with someone whose skills mirror yours, then learn together over chat and live video.",
    points: ["Two-way skill matching", "Private chat with @AI help", "Video calls with a shared whiteboard"],
    icon: Handshake,
  },
  {
    id: "mentor",
    label: "Mentoring",
    title: "Learn from people who have done it.",
    description: "Follow structured courses and live classes from verified instructors when you want a clear path.",
    points: ["Verified instructor badges", "Free preview lessons", "Live classes and recordings"],
    icon: BookOpen,
  },
  {
    id: "build",
    label: "Projects",
    title: "Build work that is worth showing.",
    description: "Join instructor-led projects on real repositories and finish with something for your portfolio.",
    points: ["Real GitHub repositories", "Shared progress checklist", "Group calls with your team"],
    icon: Layers3,
  },
  {
    id: "ai",
    label: "AI tutor",
    title: "A tutor that knows where you are.",
    description: "Ask anything about your skill, generate quizzes on demand and follow a roadmap shaped to your goal.",
    points: ["Quizzes with instant feedback", "Personal learning roadmaps", "Difficulty that adapts to you"],
    icon: Sparkles,
  },
];

export const trustSignals = [
  { id: "swap", label: "Complete a skill swap", points: 18 },
  { id: "review", label: "Receive a strong review", points: 22 },
  { id: "project", label: "Finish a team project", points: 26 },
  { id: "course", label: "Practise with the AI tutor", points: 12 },
];
