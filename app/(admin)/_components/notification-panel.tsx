"use client";

import { usePresence } from "@/components/shared/motion";
import { AdminIcon } from "./admin-icon";

export function NotificationPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { mounted, status } = usePresence(open, 140);

    if (!mounted) return null;

    return (
        <>
            <button aria-label="Close notifications" className="ad-popover-dismiss" onClick={onClose} />
            <aside className="ad-notifications sv-pop" data-state={status} aria-label="Notifications">
                <header>
                    <strong>Notifications</strong>
                    <button aria-label="Close notifications" className="ad-icon-btn" onClick={onClose}>
                        <AdminIcon name="close" size={15} />
                    </button>
                </header>
                <div className="ad-empty ad-empty-sm">
                    <AdminIcon name="bell" size={22} />
                    <strong>You&apos;re all caught up</strong>
                    <p>Admin notifications will appear here.</p>
                </div>
            </aside>
        </>
    );
}
