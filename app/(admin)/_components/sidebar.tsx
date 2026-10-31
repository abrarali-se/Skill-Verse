"use client";

import { AdminIcon, type AdminIconName } from "./admin-icon";
import { type View } from "./data-store";
import { useState } from "react";
import { toast } from "sonner";

interface SidebarProps {
    view: View;
    onView: (view: View) => void;
    open: boolean;
    onClose: () => void;
    onSignOut: () => void;
    adminName: string;
    adminEmail: string;
    adminInitials: string;
    adminAvatarUrl: string | null;
}

export function Sidebar({ view, onView, open, onClose, onSignOut, adminName, adminEmail, adminInitials, adminAvatarUrl }: SidebarProps) {
    const [accountOpen, setAccountOpen] = useState(false);
    const links: { id: View; label: string; icon: AdminIconName }[] = [
        { id: "directory", label: "User directory", icon: "users" },
        { id: "audit", label: "User audit log", icon: "audit" },
        { id: "admins", label: "Admin management", icon: "shield" },
    ];

    return (
        <>
            {/* Mobile Drawer Overlay Backdrop */}
            {open && (
                <button
                    aria-label="Close navigation"
                    className="admin-backdrop"
                    onClick={onClose}
                />
            )}

            <aside
                className={`admin-sidebar fixed inset-y-0 left-0 z-50 flex w-[244px] flex-col border-r border-white/5 bg-[#123b2b] p-6 text-white transition-transform duration-300 ease-in-out ${open ? "is-open" : ""
                    }`}
            >
                {/* Brand/Logo Area */}
                <div className="admin-brand flex items-center gap-2.5 px-2 pb-6">
                    <span>
                        <AdminIcon name="shield" size={18} />
                    </span>
                    <div>
                        Skill<span className="text-[#89c9a5]">Verse</span>
                        <small>
                            Admin
                        </small>
                    </div>
                </div>

                {/* Workspace Card */}
                <div className="admin-workspace flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 p-2.5 mb-6">
                    <span className="admin-workspace-avatar">
                        SV
                    </span>
                    <span>
                        <strong>Skill-Verse</strong>
                        <small>
                            Administration
                        </small>
                    </span>
                </div>

                {/* Navigation Elements */}
                <nav className="admin-sidebar-nav">
                    <p>
                        User Management
                    </p>
                    {links.map((link) => {
                        const isActive = view === link.id;
                        return (
                            <button
                                key={link.id}
                                className={isActive ? "active" : ""}
                                onClick={() => {
                                    onView(link.id);
                                    onClose();
                                }}
                            >
                                <span>
                                    <AdminIcon name={link.icon} size={15} />
                                </span>
                                <span>{link.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Sidebar Profile Card Footer */}
                <div className="admin-sidebar-footer">
                    {accountOpen && (
                        <>
                            <button aria-label="Close account menu" className="account-menu-backdrop" onClick={() => setAccountOpen(false)} />
                            <div className="account-menu">
                                <div className="account-menu-heading">
                                    <span>Administrator account</span>
                                    <b>Full access</b>
                                </div>
                                <div className="account-menu-identity">
                                    <span>
                                        {adminAvatarUrl ? <img src={adminAvatarUrl} alt="" /> : adminInitials}
                                    </span>
                                    <div>
                                        <strong>{adminName}</strong>
                                        <small>{adminEmail}</small>
                                    </div>
                                </div>
                                <button onClick={() => {
                                    setAccountOpen(false);
                                    toast.info("Administrator details are managed by your account permissions.");
                                }}>
                                    <AdminIcon name="shield" size={14} /> Admin details
                                </button>
                                <button onClick={onSignOut}>
                                    <AdminIcon name="logout" size={14} /> Sign out
                                </button>
                            </div>
                        </>
                    )}
                    <button className="admin-user" aria-expanded={accountOpen} onClick={() => setAccountOpen((current) => !current)}>
                        <span>
                            {adminAvatarUrl ? <img src={adminAvatarUrl} alt="" /> : adminInitials}
                        </span>
                        <div>
                            <strong>{adminName}</strong>
                            <small>{adminEmail}</small>
                        </div>
                    </button>
                </div>
            </aside>
        </>
    );
}