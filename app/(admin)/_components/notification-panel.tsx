"use client";

import { AdminIcon } from "./admin-icon";
import { toast } from "sonner";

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
                className="notification-backdrop"
                onClick={onClose}
            />

            <aside className="notification-panel">
                <div className="notification-head">
                    <div>
                        <strong>
                            Notifications
                        </strong>
                        <span>
                            3 new
                        </span>
                    </div>
                    <button onClick={() => toast.info("Notification read state is coming soon.")}>
                        Mark all read
                    </button>
                </div>

                <div className="notification-list">
                    {items.map((item, idx) => (
                        <article
                            key={idx}
                            className={item.unread ? "unread" : ""}
                        >
                            <span>
                                <AdminIcon name={item.type} size={15} />
                            </span>

                            <div>
                                <strong>
                                    {item.title}
                                </strong>
                                <p>
                                    {item.desc}
                                </p>
                                <small>
                                    {item.time}
                                </small>
                            </div>
                        </article>
                    ))}
                </div>

                <button className="view-notifications" onClick={() => toast.info("Notification history is coming soon.")}>
                    View notification history
                </button>
            </aside>
        </>
    );
}