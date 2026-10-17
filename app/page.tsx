import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  Layers3,
  Play,
  Sparkles,
  Users,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import "./landing.css";

const learningPaths = [
  {
    title: "Skill swap",
    description: "Trade knowledge, not money",
    icon: Users,
    active: true,
  },
  {
    title: "Collaborative projects",
    description: "Build portfolio-ready work",
    icon: Layers3,
    badge: "Popular",
  },
  {
    title: "Learn with AI",
    description: "A path adapted to your pace",
    icon: Sparkles,
  },
];

const possibilities = [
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

const steps = [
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

export default function Home() {
  return (
    <main className="landing-shell">
      <header className="landing-nav">
        <Link aria-label="Skill-Verse home" className="landing-home-link" href="/">
          <Brand />
        </Link>
        <nav aria-label="Main navigation" className="landing-nav-links">
          <a href="#possibilities">Explore learning</a>
          <a href="#how-it-works">How it works</a>
          <a href="#community">Community</a>
        </nav>
        <div className="landing-nav-actions">
          <ThemeToggle />
          <Link className="landing-signin" href="/login">
            Sign in
          </Link>
          <Link className="landing-join" href="/signup">
            Join free
          </Link>
        </div>
      </header>

      <section aria-labelledby="landing-title" className="landing-hero">
        <div className="landing-copy">
          <span className="landing-eyebrow">
            <Sparkles aria-hidden="true" size={15} />
            A universe of practical learning
          </span>
          <h1 id="landing-title">
            Turn what you know into what&apos;s <em>next.</em>
          </h1>
          <p>
            Swap skills, learn from mentors, build with a team, or explore with
            AI — all in one trusted student community.
          </p>
          <div className="landing-cta-row">
            <Link className="landing-primary-cta" href="/signup">
              Start learning free <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <a className="landing-secondary-cta" href="#how-it-works">
              <span>
                <Play aria-hidden="true" size={15} />
              </span>
              See how it works
            </a>
          </div>
          <div className="landing-trust">
            <div aria-hidden="true" className="landing-avatars">
              <span>AM</span>
              <span>SA</span>
              <span>HK</span>
              <span>+2k</span>
            </div>
            <p>
              <strong>Curious learners, growing together</strong>
              <span>
                <Check aria-hidden="true" size={13} />
                Student-first, safe and collaborative
              </span>
            </p>
          </div>
        </div>

        <div aria-label="A preview of Skill-Verse learning paths" className="landing-visual">
          <div aria-hidden="true" className="landing-orbit landing-orbit-one" />
          <div aria-hidden="true" className="landing-orbit landing-orbit-two" />
          <div className="learning-card">
            <div className="learning-card-top">
              <span>MY LEARNING PATH</span>
              <i>
                <Sparkles aria-hidden="true" size={15} />
              </i>
            </div>
            <h2>Build real skills, your way.</h2>
            <p>Choose the learning style that fits your next goal.</p>
            <div className="learning-options">
              {learningPaths.map(({ title, description, icon: Icon, active, badge }) => (
                <div
                  className={`learning-option${active ? " active" : ""}`}
                  key={title}
                >
                  <span>
                    <Icon aria-hidden="true" size={19} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </div>
                  {active ? (
                    <i>
                      <Check aria-hidden="true" size={13} />
                    </i>
                  ) : badge ? (
                    <b>{badge}</b>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="learning-progress">
              <span>
                <b>Ready to begin</b>
                <small>Pick a skill to unlock your path</small>
              </span>
              <Link aria-label="Complete your profile" href="/profile/complete">
                <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </div>
          </div>
          <div className="floating-note note-top">
            <span>
              <Users aria-hidden="true" size={17} />
            </span>
            <div>
              <strong>1:1 peer learning</strong>
              <small>Learn from each other</small>
            </div>
          </div>
          <div className="floating-note note-bottom">
            <span>
              <Check aria-hidden="true" size={17} />
            </span>
            <div>
              <strong>People-first community</strong>
              <small>Built around shared progress</small>
            </div>
          </div>
        </div>
      </section>

      <div aria-label="Ways to learn" className="landing-proof">
        <span>Learn by swapping</span>
        <i />
        <span>Grow with mentors</span>
        <i />
        <span>Build real projects</span>
        <i />
        <span>Explore with AI</span>
      </div>

      <section className="landing-section landing-possibilities" id="possibilities">
        <div className="landing-section-heading">
          <span>Everything you need to move forward</span>
          <h2>One goal. More than one way to reach it.</h2>
          <p>
            Learning is personal. Skill-Verse brings together flexible paths so
            you can choose the support that feels right for every new skill.
          </p>
        </div>
        <div className="possibility-grid">
          {possibilities.map(({ title, label, description, icon: Icon, featured }) => (
            <article
              className={`possibility-card${featured ? " possibility-featured" : ""}`}
              key={label}
            >
              <span className="possibility-icon">
                <Icon aria-hidden="true" size={21} />
              </span>
              <small>{label}</small>
              <h3>{title}</h3>
              <p>{description}</p>
              {featured && (
                <Link href="/signup">
                  Find a learning partner <ArrowRight aria-hidden="true" size={16} />
                </Link>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-heading">
          <span>Simple from the first step</span>
          <h2>Bring curiosity. We&apos;ll help with the path.</h2>
        </div>
        <div className="landing-steps">
          {steps.map(({ number, title, description, icon: Icon }, index) => (
            <div className="landing-step-wrap" key={number}>
              <article>
                <b>{number}</b>
                <span>
                  <Icon aria-hidden="true" size={21} />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
              {index < steps.length - 1 && <i aria-hidden="true" />}
            </div>
          ))}
        </div>
      </section>

      <section className="landing-community" id="community">
        <div className="community-quote">
          <span>
            <Users aria-hidden="true" size={22} />
          </span>
          <blockquote>
            “The best learning happens when everyone has something valuable to
            bring.”
          </blockquote>
          <p>
            That is why Skill-Verse treats every learner as a potential teacher,
            collaborator, and community builder.
          </p>
        </div>
        <div aria-label="Skill-Verse goals" className="community-numbers">
          <div>
            <strong>Share</strong>
            <span>what you already know</span>
          </div>
          <div>
            <strong>Learn</strong>
            <span>with peers and mentors</span>
          </div>
          <div>
            <strong>Build</strong>
            <span>skills through practice</span>
          </div>
        </div>
      </section>

      <section className="landing-final-cta">
        <span>YOUR NEXT SKILL STARTS HERE</span>
        <h2>Learn something useful. Share something valuable.</h2>
        <p>
          Join a student-first ecosystem built around progress, trust, and the
          people who make learning meaningful.
        </p>
        <Link href="/signup">
          Create your free account <ArrowRight aria-hidden="true" size={18} />
        </Link>
      </section>

      <footer className="landing-footer">
        <Link aria-label="Skill-Verse home" className="landing-home-link" href="/">
          <Brand />
        </Link>
        <p>Learn. Share. Build — together.</p>
        <span>© {new Date().getFullYear()} Skill-Verse</span>
      </footer>
    </main>
  );
}
