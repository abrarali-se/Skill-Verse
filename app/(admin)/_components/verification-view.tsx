"use client";

import { AdminIcon } from "./admin-icon";
import { users, type User } from "./data-store";

export function VerificationView({ onSelect }: { onSelect: (user: User) => void }) {
    const requests = users.filter((user) => user.status === "Pending");

    const avatarColors: Record<string, string> = {
        sage: "bg-[#dcefe4] text-[#286849]",
        sand: "bg-[#f4e8cf] text-[#735b2e]",
        blue: "bg-[#dceaf1] text-[#385f75]",
    };

    return (
        <section className="overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-sm animate-in fade-in-50 duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-5 border-b border-auth-border bg-auth-surface">
                <div>
                    <h2 className="font-heading text-base font-black text-auth-foreground">
                        Identity Badge Applications
                    </h2>
                    <p className="text-[11px] text-auth-muted mt-0.5">
                        Manual administrator verification pipeline for university student emails and instructor listings.
                    </p>
                </div>
                <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#fff5df] text-[#9b6c21] text-[9px] font-extrabold uppercase tracking-wide">
                    {requests.length} awaiting review
                </span>
            </div>

            <div className="divide-y divide-auth-border/60">
                {requests.map((user, idx) => (
                    <article
                        key={user.id}
                        className="flex flex-col md:flex-row md:items-center justify-between gap-5 p-5 hover:bg-auth-surface-muted/25 transition-all duration-150"
                    >
                        <div className="flex items-center gap-4 min-w-[220px]">
                            <span
                                className={`grid size-[35px] select-none place-items-center rounded-xl text-[11px] font-extrabold ${avatarColors[user.color] || avatarColors.sage
                                    }`}
                            >
                                {user.initials}
                            </span>
                            <div className="flex flex-col min-w-0">
                                <strong className="text-[12px] font-extrabold text-auth-foreground truncate">
                                    {user.name}
                                </strong>
                                <span className="text-[10px] text-auth-muted truncate">{user.email}</span>
                            </div>
                        </div>

                        <div className="flex flex-col">
                            <span className="text-[11px] font-bold text-auth-foreground">
                                {idx === 0 ? "University badge submission" : "Instructor validation upload"}
                            </span>
                            <span className="text-[9px] text-auth-subtle mt-0.5">
                                Submitted {idx === 0 ? "35 minutes" : "2 hours"} ago
                            </span>
                        </div>

                        <div className="flex gap-2 self-end md:self-auto">
                            <button
                                onClick={() => onSelect(user)}
                                className="h-8 px-3.5 rounded-lg border border-auth-border bg-auth-surface hover:bg-auth-surface-muted text-[10px] font-extrabold transition-colors"
                            >
                                Review docs
                            </button>
                            <button className="h-8 px-3.5 rounded-lg bg-auth-primary hover:bg-auth-primary-hover border border-auth-action-border text-white text-[10px] font-bold transition-all flex items-center gap-1">
                                <AdminIcon name="check" size={12} /> Approve verification
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}