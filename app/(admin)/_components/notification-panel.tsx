"use client";

import { AdminIcon } from "./admin-icon";

interface NotificationPanelProps {
    onClose: () => void;
}

export function NotificationPanel({ onClose }: NotificationPanelProps) {
    const items = [
        {
            type: "verification" as const,
            title: "New verification badge application",
            desc: "Mahnoor Fatima applied for an Instructor badge certification.",
            time: "10 minutes ago",
            unread: true,
        },
        {
            type: "shield" as const,
            title: "Profile flag limit triggered",
            desc: "Hira Khan surpassed the automated threshold for messaging flags.",
            time: "35 minutes ago",
            unread: true,
        },
        {
            type: "users" as const,
            title: "Student milestone registered",
            desc: "Skill-Verse system completed verification on its 12,000th total user.",
            time: "2 hours ago",
            unread: true,
        },
        {
            type: "audit" as const,
            title: "Weekly report ready",
            desc: "Auditors successfully compiled weekly system tracking statistics.",
            time: "Yesterday",
            unread: false,
        },
    ];

    return (
        <>
            {/* Click-Out Panel Backdrop Overlay */}
            <button
                aria-label="Close notification popover panel"
                className="fixed inset-0 z-30 bg-transparent border-0 outline-none"
                onClick={onClose}
            />

            <aside className="fixed top-14 right-4 lg:right-9 z-40 w-[350px] overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-2xl animate-in fade-in zoom-in-95 duration-100">
                <div className="flex items-center justify-between border-b border-auth-border p-4.5 bg-auth-surface">
                    <div className="flex items-center gap-2">
                        <strong className="text-[12px] font-black text-auth-foreground">
                            Notifications
                        </strong>
                        <span className="rounded-full bg-auth-primary-soft text-auth-primary text-[9px] font-bold px-2 py-0.5">
                            3 new
                        </span>
                    </div>
                    <button className="text-[10px] font-extrabold text-auth-primary hover:underline">
                        Mark all read
                    </button>
                </div>

                <div className="divide-y divide-auth-border max-h-[360px] overflow-y-auto">
                    {items.map((item, idx) => (
                        <article
                            key={idx}
                            className={`relative flex gap-3.5 p-4 transition-colors ${item.unread ? "bg-auth-primary-soft/30 dark:bg-auth-surface-muted/10" : ""
                                }`}
                        >
                            {item.unread && (
                                <span className="absolute top-4.5 right-4 w-1.5 h-1.5 rounded-full bg-auth-primary" />
                            )}

                            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#e8f3ed] text-auth-primary">
                                <AdminIcon name={item.type} size={15} />
                            </span>

                            <div className="flex flex-col gap-1 pr-3">
                                <strong className="text-[11px] font-extrabold text-auth-foreground leading-snug">
                                    {item.title}
                                </strong>
                                <p className="text-[10px] text-auth-muted leading-relaxed">
                                    {item.desc}
                                </p>
                                <small className="text-[9px] text-auth-subtle font-medium mt-0.5">
                                    {item.time}
                                </small>
                            </div>
                        </article>
                    ))}
                </div>

                <button className="w-full h-10 border-t border-auth-border bg-auth-surface hover:bg-auth-surface-muted text-[10px] font-bold text-auth-primary transition-colors text-center">
                    View notification history
                </button>
            </aside>
        </>
    );
}