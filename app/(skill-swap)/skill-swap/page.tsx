"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import "./peer-learning.css";

type Peer = {
  initials: string;
  name: string;
  trust: string;
  teaches: string;
  learns: string;
  detail: string;
  tone: string;
  about: string;
};

const peers: Peer[] = [
  {
    initials: "SK",
    name: "Sara Khan",
    trust: "96%",
    teaches: "Python",
    learns: "React",
    detail: "4.9 · 18 sessions",
    tone: "peach",
    about: "Computer science student who enjoys making Python concepts easier to understand.",
  },
  {
    initials: "HA",
    name: "Hassan Ali",
    trust: "92%",
    teaches: "Machine Learning",
    learns: "UI Design",
    detail: "4.8 · 12 sessions",
    tone: "purple",
    about: "Building practical ML projects and looking to improve product design skills.",
  },
  {
    initials: "MN",
    name: "Mahnoor Noor",
    trust: "89%",
    teaches: "Figma",
    learns: "JavaScript",
    detail: "4.7 · 9 sessions",
    tone: "green",
    about: "A product design enthusiast ready to swap Figma tips for JavaScript basics.",
  },
];

export default function PeerLearningPage() {
  const [search, setSearch] = useState("");
  const [selectedPeer, setSelectedPeer] = useState<Peer | null>(null);

  const matches = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return peers;

    return peers.filter((peer) =>
      [peer.name, peer.teaches, peer.learns].some((value) =>
        value.toLocaleLowerCase().includes(query),
      ),
    );
  }, [search]);

  return (
    <main className="peer-shell">
      <header className="peer-header">
        <Link aria-label="Skill-Verse home" className="peer-brand" href="/">
          <Brand />
        </Link>
        <nav aria-label="Peer learning navigation">
          <a aria-current="page" className="active" href="#discover">
            Discover
          </a>
          <button disabled title="Coming soon" type="button">
            My swaps
          </button>
          <button disabled title="Coming soon" type="button">
            Messages
          </button>
        </nav>
        <div className="peer-account">
          <ThemeToggle />
          <Link aria-label="Edit your profile" className="peer-account-avatar" href="/profile/complete">
            AA
          </Link>
        </div>
      </header>

      <section className="peer-main" id="discover">
        <div className="peer-welcome">
          <div>
            <span>PEER LEARNING</span>
            <h1>Learn together, grow faster.</h1>
            <p>
              Find someone who can teach what you want to learn — and share what
              you already know in return.
            </p>
          </div>
          <div className="peer-balance">
            <span>
              <Check aria-hidden="true" size={17} />
            </span>
            <div>
              <small>YOUR PROFILE IS READY</small>
              <strong>2 skills to share · 2 to learn</strong>
            </div>
          </div>
        </div>

        <form
          className="peer-search"
          onSubmit={(event) => event.preventDefault()}
          role="search"
        >
          <Search aria-hidden="true" size={19} />
          <input
            aria-label="Search skills or peers"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search a skill you want to learn..."
            value={search}
          />
          {search && (
            <button
              aria-label="Clear search"
              className="peer-clear-search"
              onClick={() => setSearch("")}
              type="button"
            >
              <X aria-hidden="true" size={17} />
            </button>
          )}
          <button className="peer-search-submit" type="submit">
            Find peers
          </button>
        </form>

        <div className="peer-content">
          <section aria-labelledby="match-heading">
            <div className="peer-section-heading">
              <div>
                <span>Recommended for you</span>
                <h2 id="match-heading">Strong skill matches</h2>
              </div>
              <p aria-live="polite">
                {matches.length} {matches.length === 1 ? "match" : "matches"}
              </p>
            </div>

            {matches.length ? (
              <div className="peer-grid">
                {matches.map((peer) => (
                  <article className="peer-card" key={peer.name}>
                    <div className="peer-person">
                      <span className={`peer-avatar ${peer.tone}`}>
                        {peer.initials}
                        <i />
                      </span>
                      <div>
                        <h3>{peer.name}</h3>
                        <p>
                          <Check aria-hidden="true" size={12} />
                          {peer.trust} trust score
                        </p>
                      </div>
                    </div>
                    <div className="peer-swap">
                      <div>
                        <small>CAN TEACH YOU</small>
                        <strong>{peer.teaches}</strong>
                      </div>
                      <span aria-hidden="true">↔</span>
                      <div>
                        <small>WANTS TO LEARN</small>
                        <strong>{peer.learns}</strong>
                      </div>
                    </div>
                    <div className="peer-card-footer">
                      <span>
                        <Clock3 aria-hidden="true" size={14} />
                        {peer.detail}
                      </span>
                      <button onClick={() => setSelectedPeer(peer)} type="button">
                        View match
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="peer-empty">
                <Search aria-hidden="true" size={22} />
                <h3>No peers found for “{search.trim()}”</h3>
                <p>Try a different name or skill, such as Python or design.</p>
                <button onClick={() => setSearch("")} type="button">
                  Clear search
                </button>
              </div>
            )}
          </section>

          <aside className="peer-aside">
            <section className="peer-tip" id="swap-tips">
              <span>
                <Users aria-hidden="true" size={20} />
              </span>
              <h2>A good first swap starts small.</h2>
              <p>
                Choose one clear topic and schedule a 30-minute intro session
                before making a longer plan.
              </p>
              <a href="#swap-tips">
                Read swap guide <ArrowRight aria-hidden="true" size={14} />
              </a>
            </section>
            <section className="peer-summary">
              <h2>Your learning interests</h2>
              <div>
                <span>Python</span>
                <span>Machine Learning</span>
              </div>
              <Link href="/profile/complete">
                <UserRound aria-hidden="true" size={15} />
                Edit profile skills
              </Link>
            </section>
          </aside>
        </div>
        <p className="peer-preview-note">
          Sample peer matches for UI preview — connecting and messaging will be
          added later.
        </p>
      </section>

      {selectedPeer && (
        <div className="peer-modal">
          <button
            aria-label="Close match details"
            className="peer-modal-backdrop"
            onClick={() => setSelectedPeer(null)}
            type="button"
          />
          <section
            aria-labelledby="peer-modal-title"
            aria-modal="true"
            className="peer-modal-card"
            role="dialog"
          >
            <button
              aria-label="Close"
              className="peer-modal-close"
              onClick={() => setSelectedPeer(null)}
              type="button"
            >
              <X aria-hidden="true" size={19} />
            </button>
            <span className={`peer-avatar peer-modal-avatar ${selectedPeer.tone}`}>
              {selectedPeer.initials}
            </span>
            <p className="peer-modal-eyebrow">PEER MATCH · {selectedPeer.trust} TRUST</p>
            <h2 id="peer-modal-title">{selectedPeer.name}</h2>
            <p className="peer-modal-about">{selectedPeer.about}</p>
            <div className="peer-modal-skills">
              <span>
                <small>Can teach you</small>
                <strong>{selectedPeer.teaches}</strong>
              </span>
              <span>
                <small>Wants to learn</small>
                <strong>{selectedPeer.learns}</strong>
              </span>
            </div>
            <p className="peer-modal-note">
              This is a UI preview. Peer requests and messaging are not connected yet.
            </p>
            <button
              className="peer-modal-done"
              onClick={() => setSelectedPeer(null)}
              type="button"
            >
              Got it
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
