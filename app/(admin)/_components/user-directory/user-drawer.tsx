"use client";

import { useState } from "react";
import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";

interface UserDrawerProps {
    user: User;
    onClose: () => void;
    onStatusChange: (user: User) => Promise<void>;
    onResetSessions: (user: User) => Promise<void>;
}

export function UserDrawer({ user, onClose, onStatusChange, onResetSessions }: UserDrawerProps) {
    const [copied, setCopied] = useState(false);
    const [working, setWorking] = useState(false);
    const avatarColors: Record<string, string> = {
        sage: "bg-[#dcefe4] text-[#286849]",
        sand: "bg-[#f4e8cf] text-[#735b2e]",
        blue: "bg-[#dceaf1] text-[#385f75]",
        rose: "bg-[#f4dfe1] text-[#8a4b50]",
        violet: "bg-[#e9e0f1] text-[#66517d]",
        amber: "bg-[#f6e7c9] text-[#805b26]",
    };

    const statusColors: Record<string, { bg: string; text: string }> = {
        active: { bg: "bg-[#46a36f]", text: "text-[#337b55] bg-[#eaf7ef] border-[#c0e2cf]" },
        pending: { bg: "bg-[#e1a843]", text: "text-[#a67528] bg-[#fbf2dc] border-[#f5e4bd]" },
        suspended: { bg: "bg-[#cf655b]", text: "text-[#b25249] bg-[#fff7f6] border-[#efccc8]" },
    };

    const statusStyle = statusColors[user.status.toLowerCase()];

    return (
        <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[390px] flex-col border-l border-auth-border bg-auth-surface shadow-2xl transition-transform duration-300 animate-in slide-in-from-right">
            {/* Drawer Head */}
            <div className="flex h-[62px] items-center justify-between border-b border-auth-border px-6">
                <span className="text-[11px] font-bold uppercase tracking-wider text-auth-secondary-foreground">
                    User Account Profile
                </span>
                <button
                    aria-label="Close profile info panel"
                    className="p-1.5 rounded-lg text-auth-subtle hover:text-auth-foreground hover:bg-auth-surface-muted transition-colors"
                    onClick={onClose}
                >
                    <span className="text-xl leading-none">&times;</span>
                </button>
            </div>

            {/* Drawer Body Container */}
            <div className="flex-1 overflow-y-auto px-6 py-7">
                {/* Profile Card Header */}
                <div className="flex flex-col items-center text-center pb-6 border-b border-auth-border">
                    <span
                        className={`grid size-[64px] select-none place-items-center rounded-2xl text-[16px] font-black ${avatarColors[user.color] || avatarColors.sage
                            }`}
                    >
                        {user.initials}
                    </span>
                    <h2 className="mt-4 font-heading text-lg font-extrabold text-auth-foreground">
                        {user.name}
                    </h2>
                    <p className="text-[11px] text-auth-muted mt-1 break-all">{user.email}</p>

                    <div className="flex gap-2 mt-4">
                        <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[9px] font-bold uppercase ${statusStyle?.text}`}
                        >
                            <span className={`size-1.5 rounded-full ${statusStyle?.bg}`} />
                            {user.status}
                        </span>
                        <span className="rounded-md bg-auth-surface-muted border border-auth-border px-2.5 py-0.5 text-[9px] font-bold uppercase text-auth-secondary-foreground">
                            {user.role}
                        </span>
                    </div>
                </div>

                {/* Info Grid */}
                <div className="py-6 border-b border-auth-border space-y-3.5">
                    {[
                        { label: "Platform Joined", value: user.joined },
                        { label: "Email Status", value: user.verified ? "Verified" : "Unverified" },
                        { label: "RIU Edu Domain", value: user.university ? "Linked (.edu.pk)" : "Non-Campus Provider" },
                    ].map((fact) => (
                        <div key={fact.label} className="flex justify-between items-center text-[11px]">
                            <span className="text-auth-muted font-medium">{fact.label}</span>
                            <span className="text-auth-foreground font-bold">{fact.value}</span>
                        </div>
                    ))}
                    <div className="flex items-center justify-between gap-3 text-[11px]">
                        <span className="shrink-0 text-auth-muted font-medium">Supabase User ID</span>
                        <div className="flex min-w-0 items-center gap-1.5">
                            <code className="truncate font-mono text-[10px] text-auth-foreground" title={user.id}>
                                {user.id}
                            </code>
                            <button
                                type="button"
                                aria-label="Copy Supabase user ID"
                                className="grid size-6 shrink-0 place-items-center rounded-md text-auth-subtle hover:bg-auth-primary-soft hover:text-auth-primary"
                                onClick={() => void navigator.clipboard.writeText(user.id).then(() => {
                                    setCopied(true);
                                    window.setTimeout(() => setCopied(false), 1500);
                                })}
                            >
                                <AdminIcon name="copy" size={13} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Unified trust score */}
                <div className="my-6 rounded-xl bg-auth-surface-muted/60 border border-auth-border p-5">
                    <div className="flex items-center justify-between mb-3.5">
                        <span className="text-[10px] font-bold text-auth-secondary-foreground uppercase tracking-wider">
                            Quality Trust Score
                        </span>
                        <strong className="font-heading text-lg font-bold text-auth-primary">
                            {user.trust}
                            <small className="text-auth-subtle text-[10px] font-medium">/100</small>
                        </strong>
                    </div>

                    <progress
                        max="100"
                        value={user.trust}
                        className={`h-2 w-full rounded-full overflow-hidden bg-auth-border/50 [&::-webkit-progress-bar]:bg-auth-border/50 [&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:rounded-full ${user.trust >= 80
                                ? "[&::-webkit-progress-value]:bg-[#4a9d6d] [&::-moz-progress-bar]:bg-[#4a9d6d]"
                                : user.trust >= 60
                                    ? "[&::-webkit-progress-value]:bg-[#d39a41] [&::-moz-progress-bar]:bg-[#d39a41]"
                                    : "[&::-webkit-progress-value]:bg-[#cc655d] [&::-moz-progress-bar]:bg-[#cc655d]"
                            }`}
                    />
                    <p className="mt-3 text-[9px] text-auth-muted leading-relaxed">
                        Metric compiled from collaborative peer reviews, swap interactions, mentoring session feedback, and project contribution flags.
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2 text-[10px]">
                        {[
                            ["Skill swaps", user.trustBreakdown.skillSwaps],
                            ["Mentoring", user.trustBreakdown.mentoring],
                            ["Projects", user.trustBreakdown.projects],
                            ["AI learning", user.trustBreakdown.aiLearning],
                        ].map(([label, value]) => (
                            <div key={label} className="rounded-lg border border-auth-border bg-auth-surface px-2.5 py-2">
                                <span className="block text-auth-muted">{label}</span>
                                <strong className="text-auth-foreground">
                                    {value === null ? "Not tracked" : value}
                                </strong>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Drawer Interaction Footer */}
            <div className="p-6 bg-auth-surface border-t border-auth-border flex flex-col gap-2.5">
                <button
                    disabled={working}
                    className="w-full h-10 rounded-lg border border-auth-border text-auth-secondary-foreground hover:bg-auth-surface-muted text-[11px] font-bold transition-colors disabled:opacity-50"
                    onClick={() => {
                        setWorking(true);
                        void onResetSessions(user).finally(() => setWorking(false));
                    }}
                >
                    Reset Password Sessions
                </button>
                <button
                    disabled={working}
                    className={`w-full h-10 rounded-lg border text-[11px] font-bold transition-colors disabled:opacity-50 ${user.status === "Suspended" ? "border-auth-border text-auth-secondary-foreground hover:bg-auth-surface-muted" : "border-[#efccc8] bg-[#fff7f6] text-[#aa4e45] hover:bg-[#ffebeb]"}`}
                    onClick={() => {
                        setWorking(true);
                        void onStatusChange(user).finally(() => setWorking(false));
                    }}
                >
                    {user.status === "Suspended" ? "Activate Account" : "Suspend Account"}
                </button>
                {copied && <span className="text-center text-[10px] text-auth-primary">User ID copied</span>}
            </div>
        </aside>
    );
}