import Link from "next/link";
import {
  ArrowRight,
  Check,
  Layers3,
  Play,
  Sparkles,
  Users,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import "./landing.css";
import { possibilities, steps } from "./landing-data";

export default function Home() {
  return (
    <main className="landing-shell landing-reimagined">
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
            Learn with people, projects & AI
          </span>
          <h1 id="landing-title">
            Learn differently.
            <br />
            <em>Grow for real.</em>
          </h1>
          <p>
            Stop collecting courses. Start exchanging knowledge, meeting
            mentors, shipping projects, and building skills you can actually
            use.
          </p>
          <div className="landing-cta-row">
            <Link className="landing-primary-cta" href="/signup">
              Start your journey <ArrowRight aria-hidden="true" size={18} />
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
              <strong>2,000+ curious learners</strong>
              <span>
                <Check aria-hidden="true" size={13} />
                Student-first, safe and collaborative
              </span>
            </p>
          </div>
        </div>

        <div
          aria-label="Skill-Verse learning dashboard preview"
          className="landing-visual landing-dashboard"
        >
          <div aria-hidden="true" className="landing-orbit landing-orbit-one" />
          <div aria-hidden="true" className="landing-orbit landing-orbit-two" />
          <div className="dashboard-window">
            <div className="dashboard-toolbar">
              <i />
              <i />
              <i />
              <span>My learning space</span>
            </div>
            <div className="dashboard-body">
              <div className="dashboard-welcome">
                <span>Good afternoon, Abrar</span>
                <strong>What will you learn today?</strong>
              </div>
              <div className="dashboard-grid">
                <article className="dash-feature dash-peer">
                  <span>
                    <Users aria-hidden="true" size={18} />
                  </span>
                  <small>SKILL SWAP</small>
                  <strong>React for Python</strong>
                  <p>Session with Sana · Today, 4:00 PM</p>
                  <div>
                    <i />
                    <i />
                    <i />
                    <b>Join session</b>
                  </div>
                </article>
                <article className="dash-mini dash-ai">
                  <span>
                    <Sparkles aria-hidden="true" size={17} />
                  </span>
                  <small>AI PATH</small>
                  <strong>UI Design basics</strong>
                  <div>
                    <i />
                  </div>
                  <p>68% complete</p>
                </article>
                <article className="dash-mini dash-project">
                  <span>
                    <Layers3 aria-hidden="true" size={17} />
                  </span>
                  <small>TEAM PROJECT</small>
                  <strong>Campus Connect</strong>
                  <p>3 tasks due this week</p>
                </article>
              </div>
            </div>
          </div>
          <div className="dashboard-float dashboard-float-top">
            <span>
              <Users aria-hidden="true" size={17} />
            </span>
            <div>
              <strong>Milestone reached</strong>
              <small>Python fundamentals</small>
            </div>
          </div>
          <div className="dashboard-float dashboard-float-bottom">
            <div className="mini-avatars">
              <i>SA</i>
              <i>AK</i>
              <i>+3</i>
            </div>
            <span>
              <strong>Your team is active</strong>
              <small>5 learners online now</small>
            </span>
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
