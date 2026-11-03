"use client";

import { Check, Circle, MessageCircle, Play, Video } from "lucide-react";
import { useState } from "react";

import { ways, type WayId } from "../landing-data";

const CHECKLIST = ["Plan the API", "Build the login page", "Connect the database", "Ship the first release"];

function SwapPreview() {
  return (
    <div className="ld-mock">
      <div className="ld-mock-row">
        <span className="ld-mock-avatar">SK</span>
        <p><strong>React for Python</strong><small>Example session, 45 minutes</small></p>
        <b className="ld-mock-tag">Full match</b>
      </div>
      <div className="ld-mock-bubble ld-mock-bubble-in">Can we start with components today?</div>
      <div className="ld-mock-bubble ld-mock-bubble-out">Yes. Then you can show me Python functions.</div>
      <div className="ld-mock-actions">
        <span><MessageCircle size={15} /> Chat</span>
        <span className="is-primary"><Video size={15} /> Join call</span>
      </div>
    </div>
  );
}

function MentorPreview() {
  return (
    <div className="ld-mock">
      <div className="ld-mock-video"><Play size={22} /></div>
      {[["Section 1: Basics", "Preview"], ["Section 2: Components", "Enrolled"], ["Section 3: State", "Enrolled"]].map(([name, tag]) => (
        <div className="ld-mock-row ld-mock-lesson" key={name}>
          <p><strong>{name}</strong></p>
          <b className="ld-mock-tag">{tag}</b>
        </div>
      ))}
    </div>
  );
}

function BuildPreview() {
  const [done, setDone] = useState([true, true, false, false]);
  const progress = Math.round((done.filter(Boolean).length / done.length) * 100);

  return (
    <div className="ld-mock">
      <div className="ld-mock-progress">
        <p><strong>Team project</strong><small>{progress}% complete</small></p>
        <i><b style={{ width: `${progress}%` }} /></i>
      </div>
      {CHECKLIST.map((item, index) => (
        <button
          type="button"
          key={item}
          className="ld-mock-check"
          aria-pressed={done[index]}
          onClick={() => setDone((current) => current.map((value, i) => (i === index ? !value : value)))}
        >
          {done[index] ? <Check size={15} /> : <Circle size={15} />}
          {item}
        </button>
      ))}
      <small className="ld-mock-hint">Tap an item to update the progress.</small>
    </div>
  );
}

function AiPreview() {
  const [answer, setAnswer] = useState<string | null>(null);
  const options = ["A list of elements", "A reusable piece of UI", "A database table"];
  const correct = options[1];

  return (
    <div className="ld-mock">
      <small className="ld-mock-label">Quick quiz</small>
      <strong className="ld-mock-question">What is a React component?</strong>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          className="ld-mock-option"
          data-result={answer === option ? (option === correct ? "right" : "wrong") : undefined}
          onClick={() => setAnswer(option)}
        >
          {option}
        </button>
      ))}
      <small className="ld-mock-hint" aria-live="polite">
        {answer ? (answer === correct ? "Correct. Components let you reuse UI." : "Not quite. Try another answer.") : "Choose an answer."}
      </small>
    </div>
  );
}

const PREVIEWS: Record<WayId, () => React.JSX.Element> = {
  swap: SwapPreview,
  mentor: MentorPreview,
  build: BuildPreview,
  ai: AiPreview,
};

export function WaysSwitcher() {
  const [active, setActive] = useState<WayId>("swap");
  const way = ways.find((item) => item.id === active) ?? ways[0];
  const index = ways.indexOf(way);
  const Preview = PREVIEWS[active];

  return (
    <div className="ld-ways">
      <div
        className="ld-ways-tabs"
        role="tablist"
        aria-label="Ways to learn"
        style={{ "--tab-index": index, "--tab-count": ways.length } as React.CSSProperties}
      >
        <span aria-hidden="true" className="ld-ways-thumb" />
        {ways.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`ld-tab-${id}`}
            aria-selected={active === id}
            aria-controls="ld-way-panel"
            onClick={() => setActive(id)}
          >
            <Icon size={16} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="ld-way-panel" id="ld-way-panel" role="tabpanel" aria-labelledby={`ld-tab-${active}`} key={active}>
        <div className="ld-way-copy">
          <h3>{way.title}</h3>
          <p>{way.description}</p>
          <ul>
            {way.points.map((point) => (
              <li key={point}><Check size={15} /> {point}</li>
            ))}
          </ul>
        </div>
        <Preview />
      </div>
    </div>
  );
}
