"use client";

import { ArrowRight, ArrowLeftRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { usePointerGlow } from "@/components/shared/motion";
import { swapSkills } from "../landing-data";

function SkillChoices({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: string;
  onChange: (skill: string) => void;
}) {
  return (
    <fieldset className="ld-swap-group">
      <legend>{label}</legend>
      <div>
        {swapSkills.map((skill) => (
          <button
            key={skill}
            type="button"
            aria-pressed={value === skill}
            disabled={skill === disabled}
            onClick={() => onChange(skill)}
          >
            {skill}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Hero() {
  const glowRef = usePointerGlow<HTMLElement>();
  const [teach, setTeach] = useState("React");
  const [learn, setLearn] = useState("Python");

  return (
    <section aria-labelledby="ld-hero-title" className="ld-hero" ref={glowRef}>
      <div aria-hidden="true" className="ld-hero-grid" />
      <div aria-hidden="true" className="ld-hero-glow" />

      <div className="ld-hero-inner">
        <div className="ld-hero-copy">
          <span className="ld-eyebrow"><Sparkles size={14} /> One profile. Four ways to grow.</span>
          <h1 id="ld-hero-title">
            Your skills are <em>worth something.</em> Trade them.
          </h1>
          <p>
            Skill-Verse connects you with people who want what you know and know what you want.
            Add mentors, real projects and an AI tutor when you need more.
          </p>
          <div className="ld-hero-actions">
            <Link className="ld-btn ld-btn-primary ld-btn-lg" href="/signup">
              Start learning free <ArrowRight size={18} />
            </Link>
            <a className="ld-btn ld-btn-ghost ld-btn-lg" href="#how">See how it works</a>
          </div>
        </div>

        <div className="ld-swap-card">
          <div className="ld-swap-head">
            <strong>Try a swap</strong>
            <small>Pick two skills</small>
          </div>

          <SkillChoices label="I can teach" value={teach} disabled={learn} onChange={setTeach} />
          <SkillChoices label="I want to learn" value={learn} disabled={teach} onChange={setLearn} />

          <div className="ld-swap-result" key={`${teach}-${learn}`}>
            <div className="ld-swap-person">
              <span>You</span>
              <small>teach</small>
              <b>{teach}</b>
            </div>
            <i aria-hidden="true"><ArrowLeftRight size={18} /></i>
            <div className="ld-swap-person">
              <span>Peer</span>
              <small>teaches</small>
              <b>{learn}</b>
            </div>
          </div>
          <p className="ld-swap-note" aria-live="polite">
            A full match means you both teach what the other wants to learn. This is only an example.
          </p>
        </div>
      </div>
    </section>
  );
}
