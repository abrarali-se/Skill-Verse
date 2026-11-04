"use client";

import { useEffect, useRef, useState } from "react";
import { Brand } from "@/components/shared/brand";
import { usePresence } from "@/components/shared/motion";
import { ACCESS_LABELS, type AdminAccess } from "@/lib/admin-permissions";
import { AdminAvatar } from "./admin-avatar";
import { AdminIcon, type AdminIconName } from "./admin-icon";
import { type View } from "./data-store";

interface SidebarProps {
    view: View;
    onView: (view: View) => void;
    open: boolean;
    onClose: () => void;
    onSignOut: () => void;
    adminName: string;
    adminInitials: string;
    adminAvatarUrl: string | null;
    adminAccess: AdminAccess;
}

const LINKS: { id: View; label: string; icon: AdminIconName }[] = [
    { id: "directory", label: "User directory", icon: "users" },
    { id: "audit", label: "Audit log", icon: "audit" },
    { id: "admins", label: "Admin management", icon: "shield" },
];

export function Sidebar({ view, onView, open, onClose, onSignOut, adminName, adminInitials, adminAvatarUrl, adminAccess }: SidebarProps) {
    const [accountOpen, setAccountOpen] = useState(false);
    const account = usePresence(accountOpen, 140);
    const backdrop = usePresence(open);
    const footerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!accountOpen) return;

        function handleClick(event: MouseEvent) {
            if (!footerRef.current?.contains(event.target as Node)) setAccountOpen(false);
        }

        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [accountOpen]);

    return (
        <>
            {backdrop.mounted && (
                <button aria-label="Close navigation" className="sv-backdrop ad-sidebar-backdrop" data-state={backdrop.status} onClick={onClose} />
            )}

            <aside className="ad-sidebar" data-open={open}>
                <div className="ad-sidebar-brand">
                    <Brand />
                    <small>Admin</small>
                </div>

                <nav aria-label="Administration" className="ad-nav" style={{ "--active": LINKS.findIndex((link) => link.id === view) } as React.CSSProperties}>
                    <span aria-hidden="true" className="ad-nav-thumb" />
                    {LINKS.map((link) => (
                        <button
                            key={link.id}
                            aria-current={view === link.id ? "page" : undefined}
                            onClick={() => {
                                onView(link.id);
                                onClose();
                            }}
                        >
                            <AdminIcon name={link.icon} size={17} />
                            {link.label}
                        </button>
                    ))}
                </nav>

                <div className="ad-sidebar-foot" ref={footerRef}>
                    {account.mounted && (
                        <div className="ad-account-menu sv-pop" data-state={account.status}>
                            <button onClick={onSignOut}>
                                <AdminIcon name="logout" size={15} /> Sign out
                            </button>
                        </div>
                    )}
                    <button className="ad-account" aria-expanded={accountOpen} onClick={() => setAccountOpen((current) => !current)}>
                        <AdminAvatar url={adminAvatarUrl} initials={adminInitials} />
                        <span>
                            <strong>{adminName}</strong>
                            <small>{ACCESS_LABELS[adminAccess]}</small>
                        </span>
                        <AdminIcon name="more" size={18} />
                    </button>
                </div>
            </aside>
        </>
    );
}
