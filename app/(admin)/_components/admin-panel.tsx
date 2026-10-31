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
import { ThemeToggle } from "@/components/shared/theme-toggle";
import "./admin.css";
import { toast } from "sonner";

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
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState("");
    const [adminProfile, setAdminProfile] = useState({ name: "Administrator", email: "", initials: "AD", avatarUrl: null as string | null });

    useEffect(() => {
        if (!selected) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [selected]);

    const refreshUsers = useCallback(async () => {
        setUsersLoading(true);
        try {
            const response = await fetch("/api/admin/users", { cache: "no-store" });
            if (!response.ok) {
                const body = await response.json().catch(() => null);
                throw new Error(body?.error ?? "Unable to refresh users.");
            }
            const data = await response.json() as User[];
            setUsers(data);
            setSelected((current) => current ? data.find((user) => user.id === current.id) ?? null : null);
            setUsersError("");
        } finally {
            setUsersLoading(false);
        }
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
            .then((profile: { name: string; email: string; initials: string; avatarUrl: string | null }) => {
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

    function comingSoon(message: string) {
        toast.info(message);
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
        <div className="admin-shell relative min-h-screen text-auth-foreground bg-auth-surface-muted dark:bg-auth-background font-sans antialiased transition-colors duration-200">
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
                adminAvatarUrl={adminProfile.avatarUrl}
            />

            {/* Main Container */}
            <main className="admin-main min-w-0 lg:ml-[244px] transition-all duration-300">
                {/* Sticky Topbar */}
                <header className="admin-topbar sticky top-0 z-20 flex h-[62px] items-center justify-between border-b border-auth-border bg-auth-surface/90 dark:bg-auth-surface/95 px-6 lg:px-9 backdrop-blur-md">
                    <button
                        aria-label="Open navigation"
                        className="mobile-menu-button"
                        onClick={() => setMenuOpen(true)}
                    >
                        <AdminIcon name="menu" size={20} />
                    </button>

                    <div className="admin-breadcrumb">
                        <span>Administration</span>
                        <b>/</b>
                        <strong>
                            {titles[view].title}
                        </strong>
                    </div>

                    <label className="admin-global-search">
                        <AdminIcon name="search" size={16} />
                        <input
                            placeholder="Search users or admin activity"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </label>

                    <div className="topbar-actions">
                        <button
                            aria-label="Refresh admin data"
                            className={`admin-refresh-button ${usersLoading ? "is-refreshing" : ""}`}
                            disabled={usersLoading}
                            onClick={() => {
                                refreshUsers().catch((error: unknown) => {
                                    setUsersError(error instanceof Error ? error.message : "Unable to refresh users.");
                                });
                            }}
                        >
                            <AdminIcon name="refresh" size={17} />
                        </button>
                        <ThemeToggle />
                        {/* Notification Trigger Button */}
                        <button
                            aria-label="Notifications"
                            aria-expanded={notificationsOpen}
                            className="relative"
                            onClick={() => setNotificationsOpen((prev) => !prev)}
                        >
                            <AdminIcon name="bell" size={19} />
                            <i />
                        </button>

                        <div className="topbar-access">
                            <strong>System Administrator</strong>
                            <small>Full access</small>
                        </div>
                    </div>
                </header>

                {/* Workspace Content */}
                {usersError && (
                    <p className="mx-6 mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 lg:mx-9">
                        {usersError}
                    </p>
                )}
                <div className="admin-content mx-auto max-w-[1450px] px-6 py-8 lg:px-9 lg:py-10">
                    {/* Page Heading Banner */}
                    <div className="page-heading flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
                        <div>
                            <span>
                                USER MANAGEMENT
                            </span>
                            <h1>
                                {titles[view].title}
                            </h1>
                            <p>
                                {titles[view].description}
                            </p>
                        </div>
                        {view === "directory" && (
                            <div className="directory-actions">
                                <button className="admin-primary" onClick={() => comingSoon("Inviting users is coming soon.")}>
                                    Invite user
                                </button>
                                <div className="relative">
                                    <button
                                        aria-expanded={exportOpen}
                                        className="export-button"
                                        onClick={() => setExportOpen((open) => !open)}
                                    >
                                        Export <AdminIcon name="chevron" size={11} className={exportOpen ? "-rotate-90" : "rotate-90"} />
                                    </button>
                                    {exportOpen && (
                                        <div className="export-menu">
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
                        <div className="admin-stats user-health-stats">
                            {[
                            { label: "Total users", value: users.length.toLocaleString(), sub: "live", bold: true },
                            { label: "Completed profiles", value: users.filter((user) => user.profileCompletion === 100).length.toLocaleString(), sub: users.length ? `${Math.round((users.filter((user) => user.profileCompletion === 100).length / users.length) * 100)}%` : "0%", desc: "completion rate" },
                            { label: "Email verified", value: users.filter((user) => user.verified).length.toLocaleString(), sub: users.length ? `${Math.round((users.filter((user) => user.verified).length / users.length) * 100)}%` : "0%", desc: "of all members" },
                            { label: "Active in 24 hours", value: activeUsers.toLocaleString(), sub: users.length ? `${Math.round((activeUsers / users.length) * 100)}%` : "0%", desc: "daily activity" },
                            { label: "Security attention", value: suspendedUsers.toLocaleString(), sub: "restricted", alert: true },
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
                        <section className="management-card">
                            <div className="directory-tabs">
                                {["All users", "Active", "Suspended"].map((item) => {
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

                            <div className="results-meta">
                                <span>
                                    <strong>{filteredUsers.length}</strong> users shown
                                </span>
                                <button className="flex items-center gap-1 hover:text-auth-foreground transition-colors font-semibold text-auth-primary">
                                    Newest first <AdminIcon name="chevron" size={11} className="rotate-90" />
                                </button>
                            </div>

                            {usersLoading ? (
                                <div className="admin-loading-state" role="status">Loading users...</div>
                            ) : (
                                <UserTable
                                    rows={filteredUsers}
                                    selected={selected}
                                    onSelect={(u) => setSelected(u)}
                                />
                            )}

                            {/* Dynamic Table Pagination Info */}
                            <div className="pagination">
                                <span className="hidden sm:inline">
                                    Showing 1–{filteredUsers.length} of {users.length}
                                </span>
                                <div>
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