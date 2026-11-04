"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";

import { trustSignals } from "../landing-data";

const BASE_SCORE = 22;
const RADIUS = 72;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TrustDemo() {
  const [active, setActive] = useState<string[]>(["swap"]);
  const score = Math.min(
    100,
    BASE_SCORE + trustSignals.filter((signal) => active.includes(signal.id)).reduce((sum, signal) => sum + signal.points, 0),
  );

  return (
    <div className="ld-trust-demo">
      <div className="ld-trust-ring">
        <svg viewBox="0 0 176 176" aria-hidden="true">
          <circle cx="88" cy="88" r={RADIUS} className="ld-trust-track" />
          <circle
            cx="88"
            cy="88"
            r={RADIUS}
            className="ld-trust-value"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - score / 100)}
          />
        </svg>
        <p aria-live="polite">
          <strong>{score}</strong>
          <small>Example score</small>
        </p>
      </div>

      <div className="ld-trust-options">
        {trustSignals.map((signal) => {
          const on = active.includes(signal.id);

          return (
            <button
              key={signal.id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                setActive((current) =>
                  current.includes(signal.id) ? current.filter((id) => id !== signal.id) : [...current, signal.id],
                )
              }
            >
              <i>{on ? <Check size={14} /> : <Plus size={14} />}</i>
              <span>{signal.label}</span>
              <b>+{signal.points}</b>
            </button>
          );
        })}
      </div>
    </div>
  );
}
