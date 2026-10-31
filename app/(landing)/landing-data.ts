import { BookOpen, Check, Layers3, Sparkles, Users } from "lucide-react";

export const possibilities = [
  {
    title: "Swap a skill with someone who wants yours.",
    label: "Peer learning",
    description:
      "Match with a peer, agree on a learning plan, and grow together through focused one-to-one sessions.",
    icon: Users,
    featured: true,
  },
  {
    title: "Get unstuck with a mentor.",
    label: "Expert guidance",
    description:
      "Find practical guidance from people who have already solved the challenges in front of you.",
    icon: BookOpen,
  },
  {
    title: "Build work worth showing.",
    label: "Real collaboration",
    description:
      "Join instructor-led teams, contribute your strengths, and gain meaningful project experience.",
    icon: Layers3,
  },
  {
    title: "Follow a path made for you.",
    label: "AI self-learning",
    description:
      "Turn a goal into clear milestones, useful resources, and practice adapted to your pace.",
    icon: Sparkles,
  },
];

export const steps = [
  {
    number: "01",
    title: "Share your goals",
    description: "Tell us what you know and what you’re ready to learn next.",
    icon: Sparkles,
  },
  {
    number: "02",
    title: "Choose your support",
    description: "Meet a peer, work with a mentor, join a project, or learn with AI.",
    icon: Users,
  },
  {
    number: "03",
    title: "Learn by doing",
    description: "Build confidence through sessions, feedback, and real progress.",
    icon: Check,
  },
];
