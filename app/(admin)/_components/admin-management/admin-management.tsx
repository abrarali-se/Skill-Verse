"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { usePresence } from "@/components/shared/motion";
import {
    ACCESS_DESCRIPTIONS,
    ACCESS_LABELS,
    hasAccess,
    type AdminAccess,
    type AssignableAccess,
} from "@/lib/admin-permissions";
import { AdminAvatar } from "../admin-avatar";
import { AdminIcon, type AdminIconName } from "../admin-icon";
import { ConfirmDialog, type ConfirmRequest } from "../confirm-dialog";
import { type User } from "../data-store";

interface AdminRecord {
    id: string;
    name: string;
    email: string;
    initials: string;
    avatarUrl: string | null;
    isRoot: boolean;
    access: AdminAccess;
}

interface AdminManagementProps {
    access: AdminAccess;
    onAdministratorChanged: (change: { userId?: string; email?: string; role: "User" | "Admin" }, options?: { refresh?: boolean }) => Promise<void>;
}

const LEVELS: { id: AssignableAccess; icon: AdminIconName }[] = [
    { id: "editor", icon: "users" },
    { id: "viewer", icon: "eye" },
];

function AccessPicker({ value, onChange }: { value: AssignableAccess; onChange: (value: AssignableAccess) => void }) {
    return (
        <div className="ad-levels" role="radiogroup" aria-label="Access level">
            {LEVELS.map(({ id, icon }) => (
                <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)}>
                    <span><AdminIcon name={icon} size={16} /></span>
                    <p>
                        <strong>{ACCESS_LABELS[id]}</strong>
                        <small>{ACCESS_DESCRIPTIONS[id]}</small>
                    </p>
                    <i>{value === id && <AdminIcon name="check" size={12} />}</i>
                </button>
            ))}
        </div>
    );
}

async function sendAdminRequest(method: "POST" | "PATCH" | "DELETE", body: Record<string, string>, fallback: string) {
    const response = await fetch("/api/admin/administrators", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.error ?? fallback);
    }

    const result = await response.json().catch(() => null);
    if (result?.warning) toast.warning(result.warning);
}

export function AdminManagement({ access, onAdministratorChanged }: AdminManagementProps) {
    const [admins, setAdmins] = useState<AdminRecord[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [search, setSearch] = useState("");
    const [selectedEmail, setSelectedEmail] = useState("");
    const [level, setLevel] = useState<AssignableAccess>("viewer");
    const [error, setError] = useState("");
    const [working, setWorking] = useState(false);
    const [loading, setLoading] = useState(true);
    const [addOpen, setAddOpen] = useState(false);
    const [managing, setManaging] = useState<AdminRecord | null>(null);
    const [managedShown, setManagedShown] = useState<AdminRecord | null>(null);
    const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
    const addModal = usePresence(addOpen);
    const manageModal = usePresence(Boolean(managing));
    const closeConfirm = useCallback(() => setConfirm(null), []);
    const canManage = hasAccess(access, "root");

    if (managing && managing !== managedShown) setManagedShown(managing);

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [adminsResponse, usersResponse] = await Promise.all([
                fetch("/api/admin/administrators", { cache: "no-store" }),
                fetch("/api/admin/users", { cache: "no-store" }),
            ]);
            const adminsBody = await adminsResponse.json().catch(() => null);
            const usersBody = await usersResponse.json().catch(() => null);
            if (!adminsResponse.ok) throw new Error(adminsBody?.error ?? "Unable to load administrators.");
            if (!usersResponse.ok) throw new Error(usersBody?.error ?? "Unable to load eligible users.");
            setAdmins(adminsBody as AdminRecord[]);
            setUsers(usersBody as User[]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadData().catch((loadError: unknown) => {
                setLoading(false);
                setError(loadError instanceof Error ? loadError.message : "Unable to load administrators.");
            });
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadData]);

    const candidates = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return [];
        const adminEmails = new Set(admins.map((admin) => admin.email.toLowerCase()));
        return users.filter((user) =>
            user.role !== "Admin" &&
            user.verified &&
            !adminEmails.has(user.email.toLowerCase()) &&
            `${user.name} ${user.email}`.toLowerCase().includes(query)
        ).slice(0, 6);
    }, [admins, search, users]);

    function closeAdd() {
        setAddOpen(false);
        setSearch("");
        setSelectedEmail("");
        setLevel("viewer");
    }

    async function addAdministrator() {
        setWorking(true);
        setError("");
        try {
            await sendAdminRequest("POST", { email: selectedEmail, access: level }, "Unable to add administrator.");
            await onAdministratorChanged({ email: selectedEmail, role: "Admin" });
            await loadData();
            closeAdd();
            toast.success("Administrator added.");
        } catch (actionError) {
            toast.error(actionError instanceof Error ? actionError.message : "Unable to add administrator.");
        } finally {
            setWorking(false);
        }
    }

    async function saveLevel() {
        if (!managing) return;
        setWorking(true);
        try {
            await sendAdminRequest("PATCH", { userId: managing.id, access: level }, "Unable to change access.");
            await loadData();
            setManaging(null);
            toast.success("Access level updated. It applies from their next action.");
        } catch (actionError) {
            toast.error(actionError instanceof Error ? actionError.message : "Unable to change access.");
        } finally {
            setWorking(false);
        }
    }

    async function removeAdministrator(admin: AdminRecord, reason: string) {
        try {
            await sendAdminRequest("DELETE", { userId: admin.id, reason }, "Unable to remove administrator.");
            await onAdministratorChanged({ userId: admin.id, role: "User" });
            await loadData();
            setManaging(null);
            toast.success("Administrator access removed.");
        } catch (actionError) {
            toast.error(actionError instanceof Error ? actionError.message : "Unable to remove administrator.");
        }
    }

    function openManage(admin: AdminRecord) {
        setLevel(admin.access === "editor" ? "editor" : "viewer");
        setManaging(admin);
    }

    const rootAdmin = admins.find((admin) => admin.isRoot);
    const otherAdmins = admins.filter((admin) => !admin.isRoot);

    return (
        <div className="ad-stack">
            <article className="ad-root-card">
                <span className="ad-root-icon"><AdminIcon name="shield" size={22} /></span>
                <div>
                    <small>Root administrator</small>
                    <h2>{rootAdmin?.name ?? (loading ? "Loading..." : "Not found")}</h2>
                    {rootAdmin?.email && <p>{rootAdmin.email}</p>}
                </div>
                <span className="ad-root-lock">Full access, can&apos;t be changed</span>
            </article>

            <section className="ad-card">
                <div className="ad-card-head">
                    <div>
                        <h2>Administrators</h2>
                        <p>{canManage ? "Choose what each administrator can do." : "Only the root administrator can change this list."}</p>
                    </div>
                    {canManage && <button className="ad-btn ad-btn-primary" disabled={loading} onClick={() => setAddOpen(true)}>Add administrator</button>}
                </div>

                {error && <p className="ad-inline-error">{error}</p>}

                {loading ? (
                    <div className="ad-table-loading" role="status" aria-label="Loading administrators">
                        {[0, 1, 2].map((row) => <span className="sv-skeleton" key={row} />)}
                    </div>
                ) : otherAdmins.length === 0 ? (
                    <div className="ad-empty">
                        <AdminIcon name="users" size={22} />
                        <strong>No other administrators</strong>
                        <p>{canManage ? "Add a verified user to share access." : "You're the only one listed here."}</p>
                    </div>
                ) : (
                    <ul className="ad-admin-list">
                        {otherAdmins.map((admin, index) => (
                            <li key={admin.id} style={{ animationDelay: `${index * 40}ms` }}>
                                <AdminAvatar url={admin.avatarUrl} initials={admin.initials} />
                                <p><strong>{admin.name}</strong><small>{admin.email}</small></p>
                                <span className="ad-level-badge" data-level={admin.access}>
                                    <AdminIcon name={admin.access === "editor" ? "users" : "eye"} size={13} />
                                    {ACCESS_LABELS[admin.access]}
                                </span>
                                {canManage && <button className="ad-btn" onClick={() => openManage(admin)}>Manage</button>}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <div className="ad-level-legend">
                {LEVELS.map(({ id, icon }) => (
                    <article key={id}>
                        <span><AdminIcon name={icon} size={16} /></span>
                        <p><strong>{ACCESS_LABELS[id]}</strong><small>{ACCESS_DESCRIPTIONS[id]}</small></p>
                    </article>
                ))}
            </div>

            {addModal.mounted && (
                <div className="ad-modal-layer">
                    <button aria-label="Close" className="sv-backdrop" data-state={addModal.status} onClick={closeAdd} />
                    <div className="ad-modal ad-modal-wide sv-pop" data-state={addModal.status} role="dialog" aria-modal="true" aria-labelledby="ad-add-title">
                        <header className="ad-modal-head">
                            <div>
                                <h2 id="ad-add-title">Add administrator</h2>
                                <p>Only users with a verified email can be added.</p>
                            </div>
                            <button aria-label="Close" className="ad-icon-btn" onClick={closeAdd}><AdminIcon name="close" size={16} /></button>
                        </header>

                        <label className="ad-search">
                            <AdminIcon name="search" size={16} />
                            <input
                                autoFocus
                                type="search"
                                aria-label="Search verified users"
                                placeholder="Search by name or email"
                                value={search}
                                onChange={(event) => {
                                    setSearch(event.target.value);
                                    setSelectedEmail("");
                                }}
                            />
                        </label>

                        <div className="ad-candidates">
                            {candidates.map((candidate) => (
                                <button key={candidate.id} type="button" aria-pressed={selectedEmail === candidate.email} onClick={() => setSelectedEmail(candidate.email)}>
                                    <AdminAvatar url={candidate.avatarUrl} initials={candidate.initials} />
                                    <span><strong>{candidate.name}</strong><small>{candidate.email}</small></span>
                                    {selectedEmail === candidate.email && <AdminIcon name="check" size={16} />}
                                </button>
                            ))}
                            {search && candidates.length === 0 && <p className="ad-candidates-empty">No verified user matches this search.</p>}
                        </div>

                        <AccessPicker value={level} onChange={setLevel} />

                        <footer>
                            <button className="ad-btn" onClick={closeAdd}>Cancel</button>
                            <button className="ad-btn ad-btn-primary" disabled={working || !selectedEmail} onClick={() => void addAdministrator()}>
                                {working && <Loader2 className="animate-spin" size={15} />}
                                {working ? "Adding..." : "Add administrator"}
                            </button>
                        </footer>
                    </div>
                </div>
            )}

            {manageModal.mounted && managedShown && (
                <div className="ad-modal-layer">
                    <button aria-label="Close" className="sv-backdrop" data-state={manageModal.status} onClick={() => setManaging(null)} />
                    <div className="ad-modal ad-modal-wide sv-pop" data-state={manageModal.status} role="dialog" aria-modal="true" aria-labelledby="ad-manage-title">
                        <header className="ad-modal-head">
                            <div>
                                <h2 id="ad-manage-title">Manage access</h2>
                                <p>{managedShown.name} · {managedShown.email}</p>
                            </div>
                            <button aria-label="Close" className="ad-icon-btn" onClick={() => setManaging(null)}><AdminIcon name="close" size={16} /></button>
                        </header>

                        <AccessPicker value={level} onChange={setLevel} />

                        <footer className="ad-modal-split">
                            <button
                                className="ad-btn ad-btn-danger-quiet"
                                onClick={() => setConfirm({
                                    title: "Remove administrator access?",
                                    description: `${managedShown.name} will lose access to the admin panel and become a regular user.`,
                                    confirmLabel: "Remove access",
                                    danger: true,
                                    reason: "required",
                                    onConfirm: (reason) => removeAdministrator(managedShown, reason),
                                })}
                            >
                                Remove access
                            </button>
                            <button
                                className="ad-btn ad-btn-primary"
                                disabled={working || level === managedShown.access}
                                onClick={() => void saveLevel()}
                            >
                                {working && <Loader2 className="animate-spin" size={15} />}
                                Save changes
                            </button>
                        </footer>
                    </div>
                </div>
            )}

            <ConfirmDialog request={confirm} onClose={closeConfirm} />
        </div>
    );
}
