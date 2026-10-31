import { Check, Lock, Mail, Sparkles } from "lucide-react";

import { Brand } from "@/components/shared/brand";
import { type AuthScreen } from "@/types/auth";

interface StoryPanelProps {
  screen: AuthScreen;
}

const supportDetails: Record<
  AuthScreen,
  { label: string; title: string; accent: string; description: string }
> = {
  login: {
    label: "Welcome back",
    title: "Your learning circle is waiting.",
    accent: "learning circle",
    description: "Continue your sessions, projects, and progress from exactly where you paused.",
  },
  signup: {
    label: "Start your journey",
    title: "One account. Four ways to grow.",
    accent: "Four ways",
    description: "Build a learning experience around your goals—not someone else’s syllabus.",
  },
  "forgot-password": {
    label: "Secure recovery",
    title: "A safe way back into your account.",
    accent: "safe way back",
    description: "We protect every recovery step while keeping the process quick and clear.",
  },
  "verify-link": {
    label: "Check your inbox",
    title: "Your secure link is on its way.",
    accent: "on its way",
    description: "Open the message from Skill-Verse and return here when verification is complete.",
  },
  "signup-success": {
    label: "Check your inbox",
    title: "Your secure link is on its way.",
    accent: "on its way",
    description: "Open the message from Skill-Verse and return here when verification is complete.",
  },
  "reset-password": {
    label: "Stronger security",
    title: "Create a password built to protect you.",
    accent: "protect you",
    description: "A strong, unique password helps keep your identity and learning history private.",
  },
  "verify-method": {
    label: "You choose",
    title: "Verify in the way that suits you.",
    accent: "suits you",
    description: "Both options are secure, private, and expire automatically after fifteen minutes.",
  },
  "verify-otp": {
    label: "Almost there",
    title: "Six digits between you and your next skill.",
    accent: "Six digits",
    description: "Your private code confirms that this email belongs to you.",
  },
};

function SupportVisual({ screen }: { screen: AuthScreen }) {
  if (screen === "login") {
    return (
      <div className="support-testimonial">
        <div className="support-stars">★★★★★</div>
        <blockquote>
          “I joined to learn Python and ended up helping someone master interface design.
          We both left with more than we expected.”
        </blockquote>
        <div className="support-person">
          <span>SM</span>
          <div>
            <strong>Sara Malik</strong>
            <small>Product designer and active learner</small>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "signup") {
    return (
      <div className="support-paths">
        {[
          ["01", "Swap a skill", "Teach one. Learn one."],
          ["02", "Meet a mentor", "Get practical guidance."],
          ["03", "Build together", "Create portfolio work."],
          ["04", "Learn with AI", "Follow your own pace."],
        ].map(([number, title, text]) => (
          <div key={number}>
            <b>{number}</b>
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (screen === "forgot-password") {
    return (
      <div className="support-security">
        <div className="security-rings">
          <span><Lock size={27} /></span>
        </div>
        <div className="security-checks">
          <span><Check size={14} /> Encrypted recovery link</span>
          <span><Check size={14} /> Expires after 15 minutes</span>
          <span><Check size={14} /> One-time use only</span>
        </div>
      </div>
    );
  }

  if (screen === "verify-method") {
    return (
      <div className="support-methods">
        <div>
          <span><Lock size={19} /></span>
          <strong>6-digit code</strong>
          <small>Fast and familiar</small>
          <b>Recommended</b>
        </div>
        <div>
          <span><Mail size={19} /></span>
          <strong>Email link</strong>
          <small>One click to verify</small>
        </div>
      </div>
    );
  }

  if (screen === "verify-otp") {
    return (
      <div className="support-code">
        <div className="support-code-mail">
          <Mail size={28} />
          <i><Check size={12} /></i>
        </div>
        <div className="support-code-digits">
          <span>4</span><span>8</span><span>•</span><span>•</span><span>•</span><span>•</span>
        </div>
        <p>Code sent securely to your email address</p>
      </div>
    );
  }

  if (screen === "reset-password") {
    return (
      <div className="support-strength">
        <div className="strength-card-head">
          <div className="strength-score">
            <span>Strong</span>
            <strong>92</strong>
            <small>/ 100</small>
          </div>
          <div className="strength-summary">
            <span>Password health</span>
            <strong>Excellent protection</strong>
            <small>Ready for your next step</small>
          </div>
        </div>
        <div className="strength-bars"><i /><i /><i /><i /></div>
        <p><Check size={14} /> 4 of 4 strength checks passed</p>
        <small className="strength-caption">A unique password is your best first defense.</small>
      </div>
    );
  }

  return (
    <div className="support-timeline">
      <div className="done">
        <b><Check size={13} /></b>
        <span><strong>Account created</strong><small>Your details are saved</small></span>
      </div>
      <i />
      <div className="active">
        <b>2</b>
        <span><strong>Open verification email</strong><small>Waiting for your confirmation</small></span>
      </div>
      <i />
      <div>
        <b>3</b>
        <span><strong>Complete your profile</strong><small>Personalize Skill-Verse</small></span>
      </div>
    </div>
  );
}

export function StoryPanel({ screen }: StoryPanelProps) {
  const support = supportDetails[screen];
  const supportClass =
    screen === "forgot-password"
      ? "forgot"
      : screen === "reset-password"
        ? "reset"
        : screen === "signup-success"
          ? "verify-link"
          : screen;
  const [before, after = ""] = support.title.split(support.accent);

  return (
    <aside className={`story-panel support-panel support-${supportClass}`}>
      <Brand />
      <div className="support-content">
        <span className="support-label"><Sparkles size={14} /> {support.label}</span>
        <h1>{before}<em>{support.accent}</em>{after}</h1>
        <p>{support.description}</p>
        <SupportVisual screen={screen} />
      </div>
    </aside>
  );
}
