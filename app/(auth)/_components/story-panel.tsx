"use client";

import { BookOpen, Check, Handshake, KeyRound, Layers3, Mail, Quote, ShieldCheck, Sparkles, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/shared/brand";
import { type AuthScreen } from "@/types/auth";

const STORY: Record<AuthScreen, { label: string; title: string; accent: string; description: string }> = {
  login: {
    label: "Welcome back",
    title: "Your learning circle is waiting.",
    accent: "learning circle",
    description: "Continue your sessions, projects and progress from exactly where you paused.",
  },
  signup: {
    label: "Start your journey",
    title: "One account. Four ways to grow.",
    accent: "Four ways",
    description: "Build a learning path around your goals, not someone else's syllabus.",
  },
  "forgot-password": {
    label: "Secure recovery",
    title: "A safe way back into your account.",
    accent: "safe way back",
    description: "We protect every recovery step and keep the process quick and clear.",
  },
  "reset-password": {
    label: "Stronger security",
    title: "Create a password built to protect you.",
    accent: "protect you",
    description: "A strong, unique password keeps your identity and learning history private.",
  },
  "signup-success": {
    label: "Check your inbox",
    title: "Your secure link is on its way.",
    accent: "on its way",
    description: "Open the message from Skill-Verse and come back when you've verified your email.",
  },
  error: {
    label: "Nothing to worry about",
    title: "Let's get you back on track.",
    accent: "back on track",
    description: "Links expire to keep your account safe. You can always request a new one.",
  },
};

const PATHS: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Handshake, title: "Swap a skill", text: "Teach one. Learn one." },
  { icon: BookOpen, title: "Meet a mentor", text: "Get practical guidance." },
  { icon: Layers3, title: "Build together", text: "Create portfolio work." },
  { icon: Sparkles, title: "Learn with AI", text: "Follow your own pace." },
];

const JOURNEY = [
  { title: "Account created", text: "Your details are saved", state: "done" },
  { title: "Open the verification email", text: "Waiting for your confirmation", state: "active" },
  { title: "Complete your profile", text: "Make Skill-Verse yours", state: "next" },
];

function Rings({ icon: Icon, items }: { icon: LucideIcon; items: string[] }) {
  return (
    <div className="au-card au-security">
      <div aria-hidden="true" className="au-rings"><span><Icon size={26} /></span></div>
      <ul>
        {items.map((item) => (
          <li key={item}><Check size={15} /> {item}</li>
        ))}
      </ul>
    </div>
  );
}

function Visual({ screen }: { screen: AuthScreen }) {
  switch (screen) {
    case "login":
      return (
        <figure className="au-card au-quote">
          <span aria-hidden="true"><Quote size={18} /></span>
          <blockquote>The best way to learn something is to teach it to someone else.</blockquote>
          <figcaption>The idea behind every skill swap</figcaption>
        </figure>
      );
    case "signup":
      return (
        <div className="au-paths">
          {PATHS.map(({ icon: Icon, title, text }) => (
            <div key={title}>
              <span><Icon size={17} /></span>
              <p><strong>{title}</strong><small>{text}</small></p>
            </div>
          ))}
        </div>
      );
    case "forgot-password":
      return <Rings icon={Mail} items={["Sent only to your inbox", "Works one time only", "Expires automatically"]} />;
    case "reset-password":
      return <Rings icon={KeyRound} items={["Use 8 or more characters", "Mix numbers and symbols", "Don't reuse an old password"]} />;
    case "signup-success":
      return (
        <ol className="au-card au-timeline">
          {JOURNEY.map(({ title, text, state }, index) => (
            <li key={title} data-state={state}>
              <b>{state === "done" ? <Check size={14} strokeWidth={3} /> : index + 1}</b>
              <p><strong>{title}</strong><small>{text}</small></p>
            </li>
          ))}
        </ol>
      );
    default:
      return <Rings icon={ShieldCheck} items={["Your account is safe", "Nothing has changed", "Request a new link any time"]} />;
  }
}

export function StoryPanel({ screen }: { screen: AuthScreen }) {
  const story = STORY[screen];
  const [before, after = ""] = story.title.split(story.accent);

  return (
    <aside className="au-story">
      <Link href="/" aria-label="Skill-Verse home" className="au-story-brand">
        <Brand tile />
      </Link>

      <div className="au-story-content" key={screen}>
        <span className="au-story-label"><Sparkles size={14} /> {story.label}</span>
        <p className="au-story-title">{before}<em>{story.accent}</em>{after}</p>
        <p className="au-story-text">{story.description}</p>
        <Visual screen={screen} />
      </div>

    </aside>
  );
}
