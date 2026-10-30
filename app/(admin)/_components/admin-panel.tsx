"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminLogin } from "./admin-login";
import { Sidebar } from "./sidebar";
import { FilterBar } from "./user-directory/filter-bar";
import { UserTable } from "./user-directory/user-table";
import { UserDrawer } from "./user-directory/user-drawer";
import { AdminManagement } from "./admin-management/admin-management";
import { VerificationView } from "./verification-view";
import { ModerationView } from "./moderation-view";
import { AuditView } from "./audit-view";
import { NotificationPanel } from "./notification-panel";
import { AdminIcon } from "./admin-icon";
import { type User, type View } from "./data-store";
import { createClient } from "@/lib/client";

export default function AdminPanel({
    initialView = "directory",
    initialAuthenticated = false,
}: {
    initialView?: View;
    initialAuthenticated?: boolean;
}) {
    const [authenticated, setAuthenticated] = useState(initialAuthenticated);
    const [view, setView] = useState<View>(initialView);
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("All roles");
    const [status, setStatus] = useState("All statuses");
    const [verification, setVerification] = useState("All users");
    const [selected, setSelected] = useState<User | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [users, setUsers] = useState<User[]>([]);
    const [usersError, setUsersError] = useState("");
    const [adminProfile, setAdminProfile] = useState({ name: "Administrator", email: "", initials: "AD" });

    const refreshUsers = useCallback(async () => {
        const response = await fetch("/api/admin/users", { cache: "no-store" });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            throw new Error(body?.error ?? "Unable to refresh users.");
        }
        const data = await response.json() as User[];
        setUsers(data);
        setSelected((current) => current ? data.find((user) => user.id === current.id) ?? null : null);
        setUsersError("");
    }, []);

    useEffect(() => {
        if (!authenticated) return;

        const supabase = createClient();
        let active = true;

        fetch("/api/admin/profile")
            .then(async (response) => {
                if (!response.ok) throw new Error("Unable to load administrator profile.");
                return response.json();
            })
            .then((profile: { name: string; email: string; initials: string }) => {
                if (active) setAdminProfile(profile);
            })
            .catch((error: unknown) => {
                if (active) setUsersError(error instanceof Error ? error.message : "Unable to load administrator profile.");
            });

        const initialLoadTimer = window.setTimeout(() => {
            refreshUsers().catch((error: unknown) => {
                if (active) setUsersError(error instanceof Error ? error.message : "Unable to load users.");
            });
        }, 0);

        const channel = supabase
            .channel("admin-user-directory")
            .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles" }, () => {
                refreshUsers().catch((error: unknown) => {
                    if (active) setUsersError(error instanceof Error ? error.message : "Unable to refresh users.");
                });
            })
            .on("postgres_changes", { event: "DELETE", schema: "public", table: "profiles" }, () => {
                refreshUsers().catch((error: unknown) => {
                    if (active) setUsersError(error instanceof Error ? error.message : "Unable to refresh users.");
                });
            })
            .subscribe();

        return () => {
            active = false;
            window.clearTimeout(initialLoadTimer);
            void supabase.removeChannel(channel);
        };
    }, [authenticated, refreshUsers]);

    function signIn() {
        setAuthenticated(true);
    }

    const signOut = useCallback(async () => {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();
        if (error) {
            setUsersError("Unable to sign out. Please try again.");
            return;
        }
        setAuthenticated(false);
    }, []);

    useEffect(() => {
        if (!authenticated) return;

        let timeoutId = window.setTimeout(() => {
            void signOut();
        }, 15 * 60 * 1000);

        const resetTimeout = () => {
            window.clearTimeout(timeoutId);
            timeoutId = window.setTimeout(() => {
                void signOut();
            }, 15 * 60 * 1000);
        };
        const activityEvents = ["click", "keydown", "pointerdown", "touchstart"];

        activityEvents.forEach((event) => window.addEventListener(event, resetTimeout));

        return () => {
            window.clearTimeout(timeoutId);
            activityEvents.forEach((event) => window.removeEventListener(event, resetTimeout));
        };
    }, [authenticated, signOut]);

    function exportCsv() {
        const header = ["Full Name", "Email", "User ID", "Verification", "Profile", "Role", "Status"];
        const rows = filteredUsers.map((user) => [user.name, user.email, user.id, user.verified ? "Email Verified" : "Email Unverified", `${user.profileCompletion}%`, user.role, user.status]);
        const csv = [header, ...rows].map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "skill-verse-users.csv";
        link.click();
        URL.revokeObjectURL(url);
        setExportOpen(false);
    }

    function exportPdf() {
        setExportOpen(false);
        window.print();
    }

    async function updateUserStatus(user: User) {
        const nextStatus = user.status === "Suspended" ? "Active" : "Suspended";
        setUsers((current) => current.map((item) => item.id === user.id ? { ...item, status: nextStatus } : item));
        setSelected((current) => current?.id === user.id ? { ...current, status: nextStatus } : current);
        const response = await fetch("/api/admin/users/status", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.id, status: nextStatus }),
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            const message = body?.error ?? "Unable to update user status.";
            setUsersError(message);
            await refreshUsers();
            throw new Error(message);
        }
        await refreshUsers();
    }

    async function updateAdministratorRole(change: { userId?: string; email?: string; role: User["role"] }, options?: { refresh?: boolean }) {
        setUsers((current) => current.map((item) =>
            (change.userId && item.id === change.userId) || (change.email && item.email.toLowerCase() === change.email.toLowerCase())
                ? { ...item, role: change.role }
                : item
        ));
        if (options?.refresh !== false) await refreshUsers();
    }

    async function resetUserSessions(user: User) {
        const response = await fetch("/api/admin/users/reset-sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.id }),
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            setUsersError(body?.error ?? "Unable to reset user sessions.");
        }
    }

    const query = search.toLowerCase();
    const filteredUsers = users.filter((user) => {
        const matchesSearch = [user.name, user.email, user.id].some((value) =>
            value.toLowerCase().includes(query)
        );
        const matchesRole = role === "All roles" || user.role === role;
        const matchesStatus = status === "All statuses" || user.status === status;
        const matchesVerification =
            verification === "All users" ||
            (verification === "Email verified" && user.verified) ||
            (verification === "University verified" && user.university) ||
            (verification === "Not verified" && !user.verified);
        return matchesSearch && matchesRole && matchesStatus && matchesVerification;
    });
    const activeUsers = users.filter((user) => user.status === "Active").length;
    const pendingVerification = users.filter((user) => !user.verified).length;
    const suspendedUsers = users.filter((user) => user.status === "Suspended").length;

    const titles: Record<View, { title: string; description: string }> = {
        directory: {
            title: "User directory",
            description: "Manage every member across the Skill-Verse platform.",
        },
        admins: {
            title: "Admin management",
            description: "Manage administrator access and user-management permissions.",
        },
        verification: {
            title: "Verification requests",
            description: "Review university and instructor badge applications.",
        },
        moderation: {
            title: "Account moderation",
            description: "Investigate reports and manage restricted accounts.",
        },
        audit: {
            title: "Audit log",
            description: "Track every administrative action made on user accounts.",
        },
    };

    if (!authenticated) return <AdminLogin onAuthenticate={signIn} />;

    return (
        <div className="relative min-h-screen text-auth-foreground bg-auth-surface-muted dark:bg-auth-background font-sans antialiased transition-colors duration-200">
            {/* Navigation Sidebar */}
            <Sidebar
                view={view}
                onView={setView}
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                onSignOut={signOut}
                adminName={adminProfile.name}
                adminEmail={adminProfile.email}
                adminInitials={adminProfile.initials}
            />

            {/* Main Container */}
            <main className="min-w-0 lg:ml-[244px] transition-all duration-300">
                {/* Sticky Topbar */}
                <header className="sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-auth-border bg-auth-surface/90 dark:bg-auth-surface/95 px-6 lg:px-9 backdrop-blur-md">
                    <button
                        aria-label="Open navigation"
                        className="lg:hidden p-2 -ml-2 text-auth-muted hover:text-auth-foreground transition-colors"
                        onClick={() => setMenuOpen(true)}
                    >
                        <AdminIcon name="menu" size={20} />
                    </button>

                    <div className="flex items-center gap-2.5 text-[11px] font-medium tracking-wide">
                        <span className="text-auth-subtle uppercase">Administration</span>
                        <span className="text-auth-border font-light">/</span>
                        <strong className="text-auth-foreground font-semibold">
                            {titles[view].title}
                        </strong>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Notification Trigger Button */}
                        <button
                            aria-label="Notifications"
                            aria-expanded={notificationsOpen}
                            className="relative p-2 rounded-lg text-auth-muted hover:text-auth-foreground hover:bg-auth-surface-muted/50 dark:hover:bg-auth-surface-muted/10 transition-all duration-150"
                            onClick={() => setNotificationsOpen((prev) => !prev)}
                        >
                            <AdminIcon name="bell" size={19} />
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full border border-auth-surface bg-[#d66b5d]" />
                        </button>

                        <div className="hidden text-right sm:block">
                            <strong className="block max-w-[180px] truncate text-[11px] font-bold text-auth-foreground">{adminProfile.name}</strong>
                            <span className="block max-w-[180px] truncate text-[9px] text-auth-muted">{adminProfile.email}</span>
                        </div>
                        <span className="grid size-8 place-items-center rounded-full bg-auth-primary-soft text-auth-primary font-bold text-[11px] select-none">
                            {adminProfile.initials}
                        </span>
                    </div>
                </header>

                {/* Workspace Content */}
                {usersError && (
                    <p className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 lg:mx-9">
                        {usersError}
                    </p>
                )}
                <div className="mx-auto max-w-[1450px] px-6 py-8 lg:px-9 lg:py-10">
                    {/* Page Heading Banner */}
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
                        <div>
                            <span className="text-[10px] font-extrabold tracking-wider text-auth-primary uppercase">
                                USER MANAGEMENT
                            </span>
                            <h1 className="mt-1.5 mb-1 font-heading text-2xl lg:text-3xl font-extrabold tracking-tight text-auth-brand-foreground dark:text-auth-foreground">
                                {titles[view].title}
                            </h1>
                            <p className="text-[12px] text-auth-muted leading-relaxed">
                                {titles[view].description}
                            </p>
                        </div>
                        {view === "directory" && (
                            <div className="flex flex-col items-stretch gap-2 sm:items-end">
                                <button className="h-[38px] rounded-lg border border-auth-action-border bg-auth-primary px-4 text-[11px] font-bold text-white shadow-[0_6px_16px_rgba(36,123,80,0.14)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-auth-primary-hover">
                                    Invite user
                                </button>
                                <div className="relative">
                                    <button
                                        aria-expanded={exportOpen}
                                        className="flex h-[34px] w-full items-center justify-center gap-2 rounded-lg border border-auth-border bg-auth-surface px-4 text-[10px] font-bold text-auth-secondary-foreground transition-colors hover:bg-auth-surface-muted sm:w-auto"
                                        onClick={() => setExportOpen((open) => !open)}
                                    >
                                        Export <AdminIcon name="chevron" size={11} className={exportOpen ? "-rotate-90" : "rotate-90"} />
                                    </button>
                                    {exportOpen && (
                                        <div className="absolute right-0 z-30 mt-1.5 w-40 rounded-lg border border-auth-border bg-auth-surface p-1 shadow-xl">
                                            <button className="block w-full rounded-md px-3 py-2 text-left text-[10px] font-semibold text-auth-secondary-foreground hover:bg-auth-primary-soft" onClick={exportCsv}>
                                                Export as CSV
                                            </button>
                                            <button className="block w-full rounded-md px-3 py-2 text-left text-[10px] font-semibold text-auth-secondary-foreground hover:bg-auth-primary-soft" onClick={exportPdf}>
                                                Export as PDF
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Quick Metrics (Directory View Only) */}
                    {view === "directory" && (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                            {[
                                { label: "Total users", value: users.length.toLocaleString(), sub: "live", bold: true },
                                { label: "Active users", value: activeUsers.toLocaleString(), sub: users.length ? `${Math.round((activeUsers / users.length) * 100)}%` : "0%", desc: "of total" },
                                { label: "Pending verification", value: pendingVerification.toLocaleString(), sub: "live", bold: true, desc: "unverified" },
                                { label: "Restricted accounts", value: suspendedUsers.toLocaleString(), sub: "live", alert: true },
                            ].map((metric) => (
                                <article
                                    key={metric.label}
                                    className="flex flex-col gap-1.5 p-4 rounded-xl border border-auth-border bg-auth-surface dark:bg-auth-surface/40 shadow-sm"
                                >
                                    <span className="text-[10px] font-semibold text-auth-muted uppercase tracking-wider">
                                        {metric.label}
                                    </span>
                                    <strong className="font-heading text-xl lg:text-2xl font-bold text-auth-foreground">
                                        {metric.value}
                                    </strong>
                                    <span className="text-[10px] text-auth-subtle">
                                        {metric.alert ? (
                                            <em className="not-italic font-bold text-[#b25249]">{metric.sub}</em>
                                        ) : metric.bold ? (
                                            <b className="font-bold text-auth-primary">{metric.sub}</b>
                                        ) : (
                                            <span>
                                                <b className="font-bold text-auth-foreground">{metric.sub}</b> {metric.desc}
                                            </span>
                                        )}
                                    </span>
                                </article>
                            ))}
                        </div>
                    )}

                    {/* Directory Core Area */}
                    {view === "directory" && (
                        <section className="overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-sm">
                            <div className="flex gap-5 border-b border-auth-border px-5">
                                {["All users", "Active", "Pending", "Suspended"].map((item) => {
                                    const isActive = item === "All users" ? status === "All statuses" : status === item;
                                    return (
                                        <button
                                            key={item}
                                            className={`relative h-11 text-[11px] font-bold transition-all duration-150 ${isActive ? "text-auth-primary" : "text-auth-muted hover:text-auth-foreground"
                                                }`}
                                            onClick={() => setStatus(item === "All users" ? "All statuses" : item)}
                                        >
                                            {item}
                                            {isActive && (
                                                <span className="absolute bottom-0 inset-x-0 h-[2.5px] rounded-t-full bg-auth-primary" />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>

                            <FilterBar
                                search={search}
                                setSearch={setSearch}
                                role={role}
                                setRole={setRole}
                                status={status}
                                setStatus={setStatus}
                                verification={verification}
                                setVerification={setVerification}
                            />

                            <div className="flex items-center justify-between px-5 py-3 text-[10px] text-auth-muted bg-auth-surface-muted/30 border-b border-auth-border font-medium">
                                <span>
                                    <strong>{filteredUsers.length}</strong> users shown
                                </span>
                                <button className="flex items-center gap-1 hover:text-auth-foreground transition-colors font-semibold text-auth-primary">
                                    Newest first <AdminIcon name="chevron" size={11} className="rotate-90" />
                                </button>
                            </div>

                            <UserTable
                                rows={filteredUsers}
                                selected={selected}
                                onSelect={(u) => setSelected(u)}
                            />

                            {/* Dynamic Table Pagination Info */}
                            <div className="flex items-center justify-between border-t border-auth-border px-5 py-3.5 text-[11px] text-auth-muted font-medium">
                                <span className="hidden sm:inline">
                                    Showing 1–{filteredUsers.length} of {users.length}
                                </span>
                                <div className="flex gap-1 mx-auto sm:mx-0">
                                    <button
                                        disabled
                                        className="h-7 px-3.5 rounded-md border border-auth-border bg-auth-surface text-[10px] text-auth-muted cursor-not-allowed opacity-50"
                                    >
                                        Previous
                                    </button>
                                    <button className="h-7 min-w-[28px] px-2.5 rounded-md bg-auth-primary text-white text-[10px] font-bold">
                                        1
                                    </button>
                                    <button className="h-7 min-w-[28px] px-2.5 rounded-md border border-auth-border bg-auth-surface text-[10px] hover:bg-auth-surface-muted/50 transition-colors">
                                        2
                                    </button>
                                    <button className="h-7 min-w-[28px] px-2.5 rounded-md border border-auth-border bg-auth-surface text-[10px] hover:bg-auth-surface-muted/50 transition-colors">
                                        3
                                    </button>
                                    <button className="h-7 px-3.5 rounded-md border border-auth-border bg-auth-surface text-[10px] hover:bg-auth-surface-muted/50 transition-colors">
                                        Next
                                    </button>
                                </div>
                            </div>
                        </section>
                    )}
                    {/* Core Feature Layout Triggers */}
                    {view === "admins" && <AdminManagement onAdministratorChanged={updateAdministratorRole} />}
                    {view === "verification" && <VerificationView onSelect={setSelected} />}
                    {view === "moderation" && <ModerationView onSelect={setSelected} />}
                    {view === "audit" && <AuditView />}
                </div>
            </main>

            {/* Notifications Panel overlay */}
            {notificationsOpen && (
                <NotificationPanel onClose={() => setNotificationsOpen(false)} />
            )}

            {/* Slide-out User Profile Drawer */}
            {selected && (
                <>
                    <button
                        aria-label="Close user details"
                        className="fixed inset-0 z-40 bg-black/30 dark:bg-black/50 backdrop-blur-sm transition-opacity"
                        onClick={() => setSelected(null)}
                    />
                    <UserDrawer
                        user={selected}
                        onClose={() => setSelected(null)}
                        onStatusChange={updateUserStatus}
                        onResetSessions={resetUserSessions}
                    />
                </>
            )}
        </div>
    );
}