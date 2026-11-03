import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/shared/brand";
import { Reveal } from "@/components/shared/motion";
import { Hero } from "./_components/hero";
import { LandingNav } from "./_components/landing-nav";
import { TrustDemo } from "./_components/trust-demo";
import { WaysSwitcher } from "./_components/ways-switcher";
import { steps } from "./landing-data";
import "./landing.css";

export default function Home() {
  return (
    <div className="ld-shell">
      <LandingNav />

      <main>
        <Hero />

        <section className="ld-section" id="ways" aria-labelledby="ld-ways-title">
          <Reveal className="ld-heading">
            <span>Ways to learn</span>
            <h2 id="ld-ways-title">Choose the support that fits the skill.</h2>
            <p>One account opens all four. Try each one below.</p>
          </Reveal>
          <Reveal delay={80}>
            <WaysSwitcher />
          </Reveal>
        </section>

        <section className="ld-section ld-how" id="how" aria-labelledby="ld-how-title">
          <Reveal className="ld-heading">
            <span>How it works</span>
            <h2 id="ld-how-title">From signup to your first session in three steps.</h2>
          </Reveal>
          <ol className="ld-steps">
            {steps.map(({ title, description, icon: Icon }, index) => (
              <Reveal as="li" delay={index * 110} key={title}>
                <span className="ld-step-icon"><Icon size={20} /></span>
                <small>Step {index + 1}</small>
                <h3>{title}</h3>
                <p>{description}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        <section className="ld-section" id="trust" aria-labelledby="ld-trust-title">
          <div className="ld-trust">
            <Reveal className="ld-heading ld-heading-left">
              <span>Trust Score</span>
              <h2 id="ld-trust-title">Your reputation goes with you.</h2>
              <p>
                Swaps, reviews, projects and learning all feed one score on your profile,
                so people can see you follow through. Tap the actions to see it move.
              </p>
            </Reveal>
            <Reveal delay={100}>
              <TrustDemo />
            </Reveal>
          </div>
        </section>

        <section className="ld-section">
          <Reveal className="ld-cta">
            <h2>What will you trade first?</h2>
            <p>Create your free account and list your first skill.</p>
            <Link className="ld-btn ld-btn-on-deep ld-btn-lg" href="/signup">
              Create your account <ArrowRight size={18} />
            </Link>
          </Reveal>
        </section>
      </main>

      <footer className="ld-footer">
        <Link aria-label="Skill-Verse home" href="/"><Brand /></Link>
        <nav aria-label="Footer">
          <a href="#ways">Ways to learn</a>
          <a href="#how">How it works</a>
          <Link href="/login">Sign in</Link>
          <Link href="/signup">Create account</Link>
        </nav>
        <small>© {new Date().getFullYear()} Skill-Verse</small>
      </footer>
    </div>
  );
}
