"use client";

import { useEffect, useState } from "react";
import { usePresence } from "@/components/shared/motion";
import { AdminAvatar } from "../admin-avatar";
import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";

interface UserDrawerProps {
    user: User | null;
    refusal: string | null;
    onClose: () => void;
    onStatusChange: (user: User) => void;
    onResetSessions: (user: User) => void;
}

export function UserDrawer({ user, refusal, onClose, onStatusChange, onResetSessions }: UserDrawerProps) {
    const { mounted, status } = usePresence(Boolean(user));
    const [shown, setShown] = useState(user);

    if (user && user !== shown) setShown(user);

    useEffect(() => {
        if (!user) return;

        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", handleKey);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKey);
        };
    }, [user, onClose]);

    if (!mounted || !shown) return null;

    const breakdown: [string, number | null][] = [
        ["Skill swaps", shown.trustBreakdown.skillSwaps],
        ["Mentoring", shown.trustBreakdown.mentoring],
        ["Projects", shown.trustBreakdown.projects],
        ["AI learning", shown.trustBreakdown.aiLearning],
    ];

    return (
        <div className="ad-drawer-layer">
            <button aria-label="Close user details" className="sv-backdrop" data-state={status} onClick={onClose} />
            <aside className="ad-drawer sv-drawer-right" data-state={status} role="dialog" aria-modal="true" aria-label={`${shown.name} details`}>
                <header>
                    <strong>User details</strong>
                    <button aria-label="Close user details" className="ad-icon-btn" onClick={onClose}>
                        <AdminIcon name="close" size={16} />
                    </button>
                </header>

                <div className="ad-drawer-body">
                    <div className="ad-drawer-profile">
                        <AdminAvatar url={shown.avatarUrl} initials={shown.initials} className="ad-avatar-lg" />
                        <h2>{shown.name}</h2>
                        <p>{shown.email}</p>
                        <div>
                            <span className="ad-status" data-status={shown.status}><i />{shown.status}</span>
                            <span className="ad-tag">{shown.role}</span>
                            <span className="ad-tag">{shown.profileCompletion === 100 ? "Profile complete" : "Profile incomplete"}</span>
                        </div>
                    </div>

                    <section className="ad-drawer-card">
                        <h3>Trust score</h3>
                        <div className="ad-drawer-score">
                            <strong>{shown.trust}</strong>
                            <small>out of 100</small>
                        </div>
                        <dl className="ad-breakdown">
                            {breakdown.map(([label, value]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd>{value ?? "Not tracked yet"}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>

                    <section className="ad-drawer-card">
                        <h3>Account</h3>
                        <dl className="ad-facts">
                            <div><dt>Email</dt><dd data-tone={shown.verified ? "good" : "warn"}>{shown.verified ? "Verified" : "Not verified"}</dd></div>
                            <div><dt>Profile</dt><dd>{shown.profileCompletion}% complete</dd></div>
                            <div><dt>Joined</dt><dd>{shown.joined}</dd></div>
                            <div><dt>Last activity</dt><dd>{shown.activity}</dd></div>
                            <div><dt>User ID</dt><dd className="ad-mono">{shown.id}</dd></div>
                        </dl>
                    </section>
                </div>

                {refusal ? (
                    <p className="ad-drawer-note"><AdminIcon name="eye" size={15} /> {refusal}</p>
                ) : (
                <footer>
                    <button className="ad-btn" onClick={() => onResetSessions(shown)}>End all sessions</button>
                    <button className={`ad-btn ${shown.status === "Suspended" ? "ad-btn-primary" : "ad-btn-danger"}`} onClick={() => onStatusChange(shown)}>
                        {shown.status === "Suspended" ? "Reinstate account" : "Suspend account"}
                    </button>
                </footer>
                )}
            </aside>
        </div>
    );
}
