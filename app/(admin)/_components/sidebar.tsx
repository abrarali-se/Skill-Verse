"use client";

import { AdminIcon, type AdminIconName } from "./admin-icon";
import { type View } from "./data-store";

interface SidebarProps {
    view: View;
    onView: (view: View) => void;
    open: boolean;
    onClose: () => void;
    onSignOut: () => void;
    adminName: string;
    adminEmail: string;
    adminInitials: string;
}

export function Sidebar({ view, onView, open, onClose, onSignOut, adminName, adminEmail, adminInitials }: SidebarProps) {
    const links: { id: View; label: string; icon: AdminIconName }[] = [
        { id: "directory", label: "User directory", icon: "users" },
        { id: "admins", label: "Admin management", icon: "shield" },
        { id: "verification", label: "Verification queue", icon: "verification" },
        { id: "moderation", label: "Moderation system", icon: "shield" },
        { id: "audit", label: "Audit action log", icon: "audit" },
    ];

    return (
        <>
            {/* Mobile Drawer Overlay Backdrop */}
            {open && (
                <button
                    aria-label="Close navigation"
                    className="fixed inset-0 z-40 bg-[#0c1e16]/40 backdrop-blur-xs lg:hidden"
                    onClick={onClose}
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-[244px] flex-col border-r border-white/5 bg-[#123b2b] p-6 text-white transition-transform duration-300 ease-in-out lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                {/* Brand/Logo Area */}
                <div className="flex items-center gap-2.5 px-2 pb-6">
                    <span className="grid size-[34px] place-items-center rounded-xl bg-white text-[#123b2b] shadow-inner">
                        <AdminIcon name="shield" size={18} />
                    </span>
                    <div className="font-heading text-[17px] font-extrabold tracking-tight">
                        Skill<span className="text-[#89c9a5]">Verse</span>
                        <small className="ml-1.5 rounded bg-white/10 px-1 py-0.5 text-[8px] font-extrabold uppercase tracking-widest text-[#b9dfc9] align-middle">
                            Admin
                        </small>
                    </div>
                </div>

                {/* Workspace Card */}
                <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/5 p-2.5 mb-6">
                    <span className="grid size-[30px] select-none place-items-center rounded-lg bg-[#dff1e7] text-[#174431] text-[10px] font-extrabold">
                        SV
                    </span>
                    <div className="flex flex-col">
                        <strong className="text-[11px] font-bold leading-none">Skill-Verse</strong>
                        <small className="mt-1 text-[9px] text-white/50 leading-none font-medium">
                            Administration
                        </small>
                    </div>
                </div>

                {/* Navigation Elements */}
                <nav className="flex-1 space-y-1">
                    <p className="px-3 mb-3 text-[8px] font-extrabold uppercase tracking-widest text-white/40">
                        User Management
                    </p>
                    {links.map((link) => {
                        const isActive = view === link.id;
                        return (
                            <button
                                key={link.id}
                                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[11px] font-medium transition-all duration-150 group ${isActive
                                        ? "bg-white/10 text-white font-bold border-l-2 border-[#7fc39d] pl-2.5"
                                        : "text-white/60 hover:bg-white/5 hover:text-white"
                                    }`}
                                onClick={() => {
                                    onView(link.id);
                                    onClose();
                                }}
                            >
                                <span className={isActive ? "text-[#7fc39d]" : "text-white/40 group-hover:text-white/60"}>
                                    <AdminIcon name={link.icon} size={15} />
                                </span>
                                <span>{link.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Sidebar Profile Card Footer */}
                <div className="flex items-center border-t border-white/10 pt-4 mt-auto">
                    <div className="flex flex-1 items-center gap-2.5">
                        <span className="grid size-8 place-items-center rounded-full bg-[#cce8d8] text-[#174431] text-[10px] font-extrabold">
                            {adminInitials}
                        </span>
                        <div className="flex flex-col">
                            <strong className="truncate text-[11px] font-bold leading-tight">{adminName}</strong>
                            <small className="max-w-[135px] truncate text-[9px] text-white/50 leading-none">{adminEmail}</small>
                        </div>
                    </div>
                    <button
                        aria-label="Sign out"
                        className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/5 transition-colors"
                        onClick={onSignOut}
                    >
                        <AdminIcon name="logout" size={17} />
                    </button>
                </div>
            </aside>
        </>
    );
}