"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";

interface UserDrawerProps {
    user: User;
    onClose: () => void;
    onStatusChange: (user: User) => Promise<void>;
    onResetSessions: (user: User) => Promise<void>;
}

export function UserDrawer({ user, onClose, onStatusChange, onResetSessions }: UserDrawerProps) {
    const [working, setWorking] = useState(false);
    const profileComplete = user.profileCompletion === 100;
    const trustTone = user.trust >= 80 ? "high" : user.trust >= 60 ? "medium" : "low";

    async function resetSessions() {
        setWorking(true);
        try {
            await onResetSessions(user);
        } finally {
            setWorking(false);
        }
    }

    async function changeStatus() {
        setWorking(true);
        try {
            await onStatusChange(user);
        } finally {
            setWorking(false);
        }
    }

    return (
        <aside className="user-drawer">
            <div className="drawer-head">
                <span>User details</span>
                <button aria-label="Close user details" onClick={onClose}>×</button>
            </div>

            <div className="drawer-profile">
                <span className={`user-avatar avatar-${user.color}`}>
                    {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.initials}
                </span>
                <h2>{user.name}</h2>
                <p>{user.email}</p>
                <div>
                    <span className={`admin-status status-${user.status.toLowerCase()}`}><i />{user.status}</span>
                    <span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
                    <span className={`drawer-profile-state state-${profileComplete ? "complete" : "incomplete"}`}>
                        {profileComplete ? "Complete" : "Incomplete"} profile
                    </span>
                </div>
            </div>

            <div className="drawer-health">
                <div>
                    <span>Profile</span>
                    <strong>{user.profileCompletion}%</strong>
                    <progress max="100" value={user.profileCompletion} />
                </div>
                <div>
                    <span>Last login</span>
                    <strong>{user.activity}</strong>
                    <small>{user.joined}</small>
                </div>
            </div>

            <dl className="user-facts">
                <div><dt>User ID</dt><dd>{user.id}</dd></div>
                <div><dt>Joined</dt><dd>{user.joined}</dd></div>
                <div><dt>Email</dt><dd className={user.verified ? "fact-good" : "fact-warn"}>{user.verified ? "Verified" : "Not verified"}</dd></div>
                <div><dt>Sign-in method</dt><dd>{user.university ? "University email" : "Email account"}</dd></div>
            </dl>

            <div className="drawer-trust">
                <div>
                    <span>Unified Trust Score</span>
                    <strong>{user.trust}<small>/100</small></strong>
                </div>
                <div className={`trust-score trust-${trustTone}`}>
                    <progress max="100" value={user.trust} />
                    <b>{user.trust}</b>
                </div>
                <div className="score-breakdown">
                    <span><b>Skill swaps</b><i>{user.trustBreakdown.skillSwaps}</i></span>
                    <span><b>Mentoring</b><i>{user.trustBreakdown.mentoring ?? "Not tracked"}</i></span>
                    <span><b>Projects</b><i>{user.trustBreakdown.projects ?? "Not tracked"}</i></span>
                    <span><b>AI learning</b><i>{user.trustBreakdown.aiLearning ?? "Not tracked"}</i></span>
                </div>
                <p>Recalculated from activity across all learning modules.</p>
            </div>

            <section className="drawer-section security-section">
                <div className="drawer-section-title">
                    <span>Security & access</span>
                    <button onClick={() => toast.info("Security management is coming soon.")}>Manage</button>
                </div>
                <div>
                    <span><AdminIcon name="shield" size={15} /><p><strong>Administrator access</strong><small>Managed by Skill-Verse permissions</small></p></span>
                    <b className="secure">Secure</b>
                </div>
                <div>
                    <span><AdminIcon name="verification" size={15} /><p><strong>Email verification</strong><small>Current account verification</small></p></span>
                    <b className={user.verified ? "secure" : "attention"}>{user.verified ? "Verified" : "Review"}</b>
                </div>
                <div>
                    <span><AdminIcon name="users" size={15} /><p><strong>Account status</strong><small>Current access state</small></p></span>
                    <b>{user.status}</b>
                </div>
            </section>

            <section className="drawer-section activity-section">
                <div className="drawer-section-title">
                    <span>Recent activity</span>
                    <button onClick={() => toast.info("Full activity history is coming soon.")}>View all</button>
                </div>
                <div><i className="activity-dot green" /><p><strong>Account status checked</strong><small>{user.activity}</small></p></div>
                <div><i className="activity-dot violet" /><p><strong>Trust score available</strong><small>Current score: {user.trust}/100</small></p></div>
                <div><i className="activity-dot amber" /><p><strong>Profile information available</strong><small>Joined {user.joined}</small></p></div>
            </section>

            {user.status === "Suspended" && (
                <div className="drawer-warning">
                    <AdminIcon name="shield" />
                    <p><strong>Restricted account</strong><span>Review moderation evidence before changing access.</span></p>
                    <button onClick={() => toast.info("Moderation review is coming soon.")}>Review</button>
                </div>
            )}

            <div className="drawer-actions">
                <button className="admin-primary" onClick={() => toast.info("Public profiles are coming soon.")}>Open public profile</button>
                <button className="admin-secondary" disabled={working} onClick={() => void resetSessions()}>Reset password sessions</button>
                <button className={user.status === "Suspended" ? "admin-secondary" : "admin-danger"} disabled={working} onClick={() => void changeStatus()}>
                    {user.status === "Suspended" ? "Reinstate account" : "Suspend account"}
                </button>
            </div>
        </aside>
    );
}
