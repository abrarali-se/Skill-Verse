"use client";

import { AdminIcon } from "./admin-icon";
import { users, type User } from "./data-store";

export function ModerationView({ onSelect }: { onSelect: (user: User) => void }) {
    const flagged = users.filter((user) => user.status === "Suspended" || user.trust < 60);

    const avatarColors: Record<string, string> = {
        rose: "bg-[#f4dfe1] text-[#8a4b50]",
    };

    return (
        <section className="overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-5 border-b border-auth-border bg-auth-surface">
                <div>
                    <h2 className="font-heading text-base font-black text-auth-foreground">
                        Open Report Incidents
                    </h2>
                    <p className="text-[11px] text-auth-muted mt-0.5">
                        Manage flagged profiles, user reports, and platform restrictions to maintain learning community standards.
                    </p>
                </div>
                <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#fff5df] text-[#9b6c21] text-[9px] font-extrabold uppercase tracking-wide">
                    {flagged.length} open report case
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 bg-auth-surface-muted/30">
                {flagged.map((user) => (
                    <article
                        key={user.id}
                        className="flex flex-col p-5 rounded-xl border border-auth-border bg-auth-surface shadow-xs"
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-auth-border/50 mb-4">
                            <span className="text-[9px] font-extrabold tracking-widest text-auth-subtle">
                                INCIDENT ID #SV-1842
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#b25249]">
                                <span className="size-1.5 rounded-full bg-[#cf655b]" />
                                {user.status}
                            </span>
                        </div>

                        <div className="flex items-center gap-3.5">
                            <span
                                className={`grid size-[35px] select-none place-items-center rounded-xl text-[11px] font-extrabold ${avatarColors[user.color] || "bg-[#f4dfe1] text-[#8a4b50]"
                                    }`}
                            >
                                {user.initials}
                            </span>
                            <div className="flex flex-col">
                                <strong className="text-[12px] font-extrabold text-auth-foreground">
                                    {user.name}
                                </strong>
                                <span className="text-[10px] text-auth-subtle">{user.email}</span>
                            </div>
                        </div>

                        <p className="my-4 text-[11px] text-auth-muted leading-relaxed">
                            Targeted by multiple active student accounts for utilizing inappropriate messaging language within Skill Swap conversation boxes.
                        </p>

                        <div className="flex justify-between items-center text-[10px] text-auth-subtle font-medium pb-4 border-b border-auth-border/50 mb-4">
                            <span>3 distinct user reports</span>
                            <span>Opened 1 day ago</span>
                        </div>

                        <button
                            onClick={() => onSelect(user)}
                            className="w-full h-8.5 rounded-lg border border-auth-border bg-auth-surface-muted/60 hover:bg-auth-surface-muted text-[10px] font-bold text-auth-primary transition-all flex items-center justify-center gap-1.5"
                        >
                            Review complete incident case <AdminIcon name="chevron" size={13} />
                        </button>
                    </article>
                ))}
            </div>
        </section>
    );
}