"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { usePresence } from "@/components/shared/motion";
import { ThemeSelect } from "@/components/shared/theme-select";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { hasAccess, userActionRefusal, type AdminAccess } from "@/lib/admin-permissions";
import { createClient } from "@/lib/client";
import { AdminManagement } from "./admin-management/admin-management";
import { AdminIcon, type AdminIconName } from "./admin-icon";
import { AdminLogin } from "./admin-login";
import { AuditView } from "./audit-view";
import { ConfirmDialog, type ConfirmRequest } from "./confirm-dialog";
import { type User, type View } from "./data-store";
import { NotificationPanel } from "./notification-panel";
import { Sidebar } from "./sidebar";
import { DEFAULT_FILTERS, FilterBar, type DirectoryFilters } from "./user-directory/filter-bar";
import { UserDrawer } from "./user-directory/user-drawer";
import { UserTable } from "./user-directory/user-table";
import "./admin.css";

const PAGE_SIZE = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

const TITLES: Record<View, { title: string; description: string }> = {
    directory: { title: "User directory", description: "View and manage every member of Skill-Verse." },
    audit: { title: "Audit log", description: "Review the actions administrators have taken." },
    admins: { title: "Admin management", description: "Control who can access this panel." },
};

const STATUS_TABS = ["All", "Active", "Suspended"] as const;
type StatusTab = (typeof STATUS_TABS)[number];
type SortOrder = "newest" | "oldest" | "name";

function matchesTrust(score: number, filter: string) {
    if (filter === "80 to 100") return score >= 80;
    if (filter === "60 to 79") return score >= 60 && score < 80;
    if (filter === "Below 60") return score < 60;
    return true;
}

function matchesJoined(joined: string, filter: string, now: number) {
    const time = Date.parse(joined);
    if (filter === "Any time" || Number.isNaN(time)) return true;
    if (filter === "Last 7 days") return now - time <= 7 * DAY_MS;
    if (filter === "Last 30 days") return now - time <= 30 * DAY_MS;
    return new Date(time).getFullYear() === new Date(now).getFullYear();
}

function matchesVerification(user: User, filter: string) {
    if (filter === "Email verified") return user.verified;
    if (filter === "Not verified") return !user.verified;
    return true;
}

export default function AdminPanel({
    initialView = "directory",
    initialAuthenticated = false,
}: {
    initialView?: View;
    initialAuthenticated?: boolean;
}) {
    const [now] = useState(() => Date.now());
    const [authenticated, setAuthenticated] = useState(initialAuthenticated);
    const [view, setView] = useState<View>(initialView);
    const [search, setSearch] = useState("");
    const [filters, setFilters] = useState<DirectoryFilters>(DEFAULT_FILTERS);
    const [statusTab, setStatusTab] = useState<StatusTab>("All");
    const [sort, setSort] = useState<SortOrder>("newest");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<User | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
    const [users, setUsers] = useState<User[]>([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [usersError, setUsersError] = useState("");
    const [adminProfile, setAdminProfile] = useState({ id: "", name: "Administrator", email: "", initials: "AD", avatarUrl: null as string | null, access: "viewer" as AdminAccess });
    const exportMenu = usePresence(exportOpen, 140);
    const closeConfirm = useCallback(() => setConfirm(null), []);
    const closeDrawer = useCallback(() => setSelected(null), []);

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
            .then((profile: typeof adminProfile) => {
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

    const filteredUsers = useMemo(() => {
        const query = search.trim().toLowerCase();

        const rows = users.filter((user) =>
            [user.name, user.email, user.id].some((value) => value.toLowerCase().includes(query)) &&
            (filters.role === "All roles" || user.role === filters.role) &&
            (statusTab === "All" || user.status === statusTab) &&
            matchesVerification(user, filters.verification) &&
            matchesTrust(user.trust, filters.trust) &&
            matchesJoined(user.joined, filters.joined, now)
        );

        return [...rows].sort((a, b) => {
            if (sort === "name") return a.name.localeCompare(b.name);
            const difference = Date.parse(b.joined) - Date.parse(a.joined);
            return sort === "newest" ? difference : -difference;
        });
    }, [users, search, filters, statusTab, sort, now]);

    const pageCount = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const pageRows = filteredUsers.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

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
        window.setTimeout(() => window.print(), 160);
    }

    async function updateUserStatus(user: User, reason: string) {
        const nextStatus = user.status === "Suspended" ? "Active" : "Suspended";
        const response = await fetch("/api/admin/users/status", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.id, status: nextStatus, reason }),
        });
        if (!response.ok) {
            const body = await response.json().catch(() => null);
            toast.error(body?.error ?? "Unable to update user status.");
            await refreshUsers().catch(() => undefined);
            return;
        }
        const result = await response.json().catch(() => null);
        toast.success(nextStatus === "Suspended" ? `${user.name} was suspended and signed out.` : `${user.name} was reinstated.`);
        if (result?.warning) toast.warning(result.warning);
        await refreshUsers().catch(() => undefined);
    }

    async function updateAdministratorRole(change: { userId?: string; email?: string; role: User["role"] }, options?: { refresh?: boolean }) {
        setUsers((current) => current.map((item) =>
            (change.userId && item.id === change.userId) || (change.email && item.email.toLowerCase() === change.email.toLowerCase())
                ? { ...item, role: change.role }
                : item
        ));
        if (options?.refresh !== false) await refreshUsers();
    }

    async function resetUserSessions(user: User, reason: string) {
        const response = await fetch("/api/admin/users/reset-sessions", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId: user.id, reason }),
        });
        const result = await response.json().catch(() => null);
        if (!response.ok) {
            toast.error(result?.error ?? "Unable to end user sessions.");
            return;
        }
        toast.success(`${user.name} was signed out everywhere.`);
        if (result?.warning) toast.warning(result.warning);
    }

    function requestStatusChange(user: User) {
        const suspending = user.status !== "Suspended";
        setConfirm({
            title: suspending ? `Suspend ${user.name}?` : `Reinstate ${user.name}?`,
            description: suspending
                ? "They won't be able to sign in until you reinstate the account."
                : "They will be able to sign in and use Skill-Verse again.",
            confirmLabel: suspending ? "Suspend account" : "Reinstate account",
            danger: suspending,
            reason: "required",
            onConfirm: (reason) => updateUserStatus(user, reason),
        });
    }

    function requestSessionReset(user: User) {
        setConfirm({
            title: `End all sessions for ${user.name}?`,
            description: "They will be signed out on every device and will need to sign in again.",
            confirmLabel: "End sessions",
            reason: "optional",
            onConfirm: (reason) => resetUserSessions(user, reason),
        });
    }

    if (!authenticated) return <AdminLogin />;

    const completeProfiles = users.filter((user) => user.profileCompletion === 100).length;
    const verifiedUsers = users.filter((user) => user.verified).length;
    const percent = (value: number) => (users.length ? `${Math.round((value / users.length) * 100)}%` : "0%");
    const stats: { label: string; value: number; note: string; icon: AdminIconName; tone?: string }[] = [
        { label: "Total users", value: users.length, note: "All accounts", icon: "users" },
        { label: "Email verified", value: verifiedUsers, note: `${percent(verifiedUsers)} of users`, icon: "verification" },
        { label: "Complete profiles", value: completeProfiles, note: `${percent(completeProfiles)} of users`, icon: "check" },
        { label: "Suspended", value: users.filter((user) => user.status === "Suspended").length, note: "Restricted accounts", icon: "warning", tone: "danger" },
    ];

    return (
        <div className="ad-shell">
            <Sidebar
                view={view}
                onView={setView}
                open={menuOpen}
                onClose={() => setMenuOpen(false)}
                onSignOut={signOut}
                adminName={adminProfile.name}
                adminInitials={adminProfile.initials}
                adminAvatarUrl={adminProfile.avatarUrl}
                adminAccess={adminProfile.access}
            />

            <div className="ad-main">
                <header className="ad-topbar">
                    <button aria-label="Open navigation" className="ad-icon-btn ad-menu-btn" onClick={() => setMenuOpen(true)}>
                        <AdminIcon name="menu" size={20} />
                    </button>
                    <strong className="ad-topbar-title">{TITLES[view].title}</strong>
                    <div className="ad-topbar-actions">
                        <button
                            aria-label="Refresh data"
                            className={`ad-icon-btn ${usersLoading ? "is-spinning" : ""}`}
                            disabled={usersLoading}
                            onClick={() => {
                                refreshUsers().catch((error: unknown) => {
                                    setUsersError(error instanceof Error ? error.message : "Unable to refresh users.");
                                });
                            }}
                        >
                            <AdminIcon name="refresh" size={17} />
                        </button>
                        <ThemeSelect className="ad-theme-select" />
                        <ThemeToggle />
                        <button aria-label="Notifications" aria-expanded={notificationsOpen} className="ad-icon-btn" onClick={() => setNotificationsOpen((value) => !value)}>
                            <AdminIcon name="bell" size={18} />
                        </button>
                    </div>
                    <NotificationPanel open={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
                </header>

                <main className="ad-content" key={view}>
                    <div className="ad-heading">
                        <div>
                            <h1>{TITLES[view].title}</h1>
                            <p>{TITLES[view].description}</p>
                        </div>
                        {view === "directory" && (
                            <div className="ad-export">
                                <button className="ad-btn" aria-expanded={exportOpen} onClick={() => setExportOpen((value) => !value)}>
                                    Export <AdminIcon name="chevron" size={13} className={exportOpen ? "-rotate-90" : "rotate-90"} />
                                </button>
                                {exportMenu.mounted && (
                                    <div className="ad-menu sv-pop" data-state={exportMenu.status}>
                                        <button onClick={exportCsv}>Export as CSV</button>
                                        <button onClick={exportPdf}>Export as PDF</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {usersError && <p className="ad-page-error" role="alert">{usersError}</p>}
                    {adminProfile.id && !hasAccess(adminProfile.access, "editor") && (
                        <p className="ad-readonly"><AdminIcon name="eye" size={16} /> You have view-only access. Ask the root administrator if you need to make changes.</p>
                    )}

                    {view === "directory" && (
                        <>
                            <div className="ad-stats">
                                {stats.map((stat, index) => (
                                    <article key={stat.label} data-tone={stat.tone} style={{ animationDelay: `${index * 50}ms` }}>
                                        <span><AdminIcon name={stat.icon} size={17} /></span>
                                        <strong>{stat.value.toLocaleString()}</strong>
                                        <p>{stat.label}</p>
                                        <small>{stat.note}</small>
                                    </article>
                                ))}
                            </div>

                            <section className="ad-card">
                                <div
                                    className="ad-tabs"
                                    role="tablist"
                                    aria-label="Filter by status"
                                    style={{ "--tab-index": STATUS_TABS.indexOf(statusTab) } as React.CSSProperties}
                                >
                                    <span aria-hidden="true" className="ad-tabs-thumb" />
                                    {STATUS_TABS.map((tab) => (
                                        <button
                                            key={tab}
                                            role="tab"
                                            aria-selected={statusTab === tab}
                                            onClick={() => {
                                                setStatusTab(tab);
                                                setPage(1);
                                            }}
                                        >
                                            {tab}
                                        </button>
                                    ))}
                                </div>

                                <FilterBar
                                    search={search}
                                    setSearch={(value) => {
                                        setSearch(value);
                                        setPage(1);
                                    }}
                                    filters={filters}
                                    setFilters={(value) => {
                                        setFilters(value);
                                        setPage(1);
                                    }}
                                />

                                <div className="ad-results">
                                    <span><strong>{filteredUsers.length}</strong> {filteredUsers.length === 1 ? "user" : "users"}</span>
                                    <label>
                                        Sort by
                                        <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
                                            <option value="newest">Newest first</option>
                                            <option value="oldest">Oldest first</option>
                                            <option value="name">Name</option>
                                        </select>
                                    </label>
                                </div>

                                <UserTable rows={pageRows} selected={selected} loading={usersLoading} onSelect={setSelected} />

                                {pageCount > 1 && (
                                    <div className="ad-pagination">
                                        <span>Page {currentPage} of {pageCount}</span>
                                        <div>
                                            <button className="ad-btn" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
                                            <button className="ad-btn" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
                                        </div>
                                    </div>
                                )}
                            </section>
                        </>
                    )}

                    {view === "audit" && <AuditView />}
                    {view === "admins" && <AdminManagement access={adminProfile.access} onAdministratorChanged={updateAdministratorRole} />}
                </main>
            </div>

            <UserDrawer
                user={selected}
                refusal={selected && userActionRefusal({
                    actorId: adminProfile.id,
                    actorAccess: adminProfile.access,
                    targetId: selected.id,
                    targetIsAdmin: selected.role === "Admin",
                    targetIsRoot: false,
                })}
                onClose={closeDrawer}
                onStatusChange={requestStatusChange}
                onResetSessions={requestSessionReset}
            />
            <ConfirmDialog request={confirm} onClose={closeConfirm} />
        </div>
    );
}
