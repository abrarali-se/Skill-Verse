"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";
import { Loader2 } from "lucide-react";

interface AdminRecord {
    id: string;
    name: string;
    email: string;
    initials: string;
    avatarUrl: string | null;
    isRoot: boolean;
}

interface AdminManagementProps {
    onAdministratorChanged: (change: { userId?: string; email?: string; role: "User" | "Admin" }, options?: { refresh?: boolean }) => Promise<void>;
}

export function AdminManagement({ onAdministratorChanged }: AdminManagementProps) {
    const [admins, setAdmins] = useState<AdminRecord[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [search, setSearch] = useState("");
    const [selectedEmail, setSelectedEmail] = useState("");
    const [error, setError] = useState("");
    const [working, setWorking] = useState(false);
    const [loading, setLoading] = useState(true);
    const [showAdd, setShowAdd] = useState(false);
    const [editing, setEditing] = useState<AdminRecord | "new" | null>(null);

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
            (!query || `${user.name} ${user.email}`.toLowerCase().includes(query))
        ).slice(0, 6);
    }, [admins, search, users]);

    async function addAdministrator() {
        const email = selectedEmail || search.trim();
        if (!email) {
            toast.error("Select a verified user or enter their email.");
            return;
        }
        setWorking(true);
        setError("");
        try {
            const response = await fetch("/api/admin/administrators", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const body = await response.json().catch(() => null);
            if (!response.ok) throw new Error(body?.error ?? "Unable to add administrator.");
            await onAdministratorChanged({ email, role: "Admin" });
            await loadData();
            setSearch("");
            setSelectedEmail("");
            setShowAdd(false);
            setEditing(null);
            toast.success("Administrator access granted.");
        } catch (actionError) {
            const message = actionError instanceof Error ? actionError.message : "Unable to add administrator.";
            setError(message);
            toast.error(message);
        } finally {
            setWorking(false);
        }
    }

    async function removeAdministrator(admin: AdminRecord) {
        setWorking(true);
        try {
            const response = await fetch("/api/admin/administrators", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: admin.id }),
            });
            const body = await response.json().catch(() => null);
            if (!response.ok) throw new Error(body?.error ?? "Unable to remove administrator.");
            await onAdministratorChanged({ userId: admin.id, role: "User" });
            await loadData();
            toast.success("Administrator access removed.");
        } catch (actionError) {
            toast.error(actionError instanceof Error ? actionError.message : "Unable to remove administrator.");
        } finally {
            setWorking(false);
        }
    }

    const rootAdmin = admins.find((admin) => admin.isRoot);

    return (
        <section className="admin-management">
            <article className="root-admin-card">
                <span className="root-admin-icon"><AdminIcon name="shield" size={22} /></span>
                <div>
                    <span className="protected-badge">LOCKED ADMINISTRATOR</span>
                    <h2>{rootAdmin?.name ?? "Abrar Ali"}</h2>
                    <p>{rootAdmin?.email ?? "abrarali.se@gmail.com"} · This permanent administrator cannot be edited or removed.</p>
                </div>
                <span className="protected-badge"><AdminIcon name="check" size={11} /> Protected account</span>
            </article>

            <section className="management-card">
                <div className="card-heading">
                    <div><h2>Administrators</h2><p>Control who can manage users and which actions they can perform.</p></div>
                    <button className="admin-primary" disabled={loading || working} type="button" onClick={() => { setShowAdd(true); setEditing("new"); }}>{loading ? <><Loader2 className="animate-spin" size={14} /> Loading...</> : "Add administrator"}</button>
                </div>
                {error && <p className="border-b border-red-200 bg-red-50 px-5 py-3 text-xs text-red-700">{error}</p>}
                <div className="admin-manager-list">
                    {loading ? <div className="admin-loading-state" role="status"><Loader2 className="animate-spin" size={18} /> Loading administrators...</div> : admins.map((admin) => (
                        <article key={admin.id}>
                            <span className="manager-avatar">{admin.avatarUrl ? <img src={admin.avatarUrl} alt="" /> : admin.initials}</span>
                            <div className="manager-identity"><strong>{admin.name}</strong><small>{admin.email}</small></div>
                            <div className="manager-role"><strong>{admin.isRoot ? "Locked full access" : "Editor admin"}</strong><span>{admin.isRoot ? "All users, admins, and audit history" : "View and edit user accounts"}</span></div>
                            <span className="manager-active">● {admin.isRoot ? "Now" : "Active"}</span>
                            {admin.isRoot ? <span className="locked-label">Locked</span> : <button className="manage-admin-button" type="button" onClick={() => setEditing(admin)}>Manage access</button>}
                        </article>
                    ))}
                </div>
            </section>

            <div className="permission-cards">
                <article><AdminIcon name="users" /><div><strong>Editor admin</strong><p>Can view users, update account states, and manage user access.</p></div></article>
                <article><AdminIcon name="shield" /><div><strong>Viewer admin</strong><p>Can inspect users and activity without making changes.</p></div></article>
                <article><AdminIcon name="audit" /><div><strong>Locked full access</strong><p>Permanent owner role with complete administrative access.</p></div></article>
            </div>

            {showAdd && (
                <div className="admin-access-modal">
                    <header><div><span><AdminIcon name="users" /></span><p><strong>Add administrator</strong><small>Only verified users can be granted access.</small></p></div><button onClick={() => { setShowAdd(false); setEditing(null); }}>×</button></header>
                    <label className="admin-global-search"><AdminIcon name="search" size={16} /><input autoFocus placeholder="Search verified users by name or email" value={search} onChange={(event) => { setSearch(event.target.value); setSelectedEmail(""); }} /></label>
                    <div className="admin-manager-list">
                        {candidates.map((candidate) => (
                            <button className={selectedEmail === candidate.email ? "selected" : ""} key={candidate.id} onClick={() => setSelectedEmail(candidate.email)} type="button">
                                <span className="manager-avatar">{candidate.initials}</span><span className="manager-identity"><strong>{candidate.name}</strong><small>{candidate.email}</small></span><AdminIcon name={selectedEmail === candidate.email ? "check" : "chevron"} size={15} />
                            </button>
                        ))}
                    </div>
                    {search && candidates.length === 0 && <p className="empty-state">No verified normal user matched this search.</p>}
                    <div className="permission-picker"><span>ACCESS LEVEL</span><button className="active" type="button" onClick={() => toast.info("Access-level permissions are coming soon.")}><AdminIcon name="users" /><p><strong>Editor admin</strong><small>Permission controls are coming soon.</small></p><b><AdminIcon name="check" size={12} /></b></button><button type="button" onClick={() => toast.info("Access-level permissions are coming soon.")}><AdminIcon name="shield" /><p><strong>Viewer admin</strong><small>Permission controls are coming soon.</small></p></button></div>
                    <footer><button className="admin-secondary" onClick={() => { setShowAdd(false); setEditing(null); }}>Cancel</button><button className="admin-primary" disabled={working} onClick={() => void addAdministrator()}>{working ? "Adding..." : "Add administrator"}</button></footer>
                </div>
            )}

            {editing && editing !== "new" && !showAdd && (
                <div className="admin-access-modal">
                    <header><div><span><AdminIcon name="shield" /></span><p><strong>Manage access</strong><small>{editing.name} · {editing.email}</small></p></div><button onClick={() => setEditing(null)}>×</button></header>
                    <div className="permission-picker"><span>ACCESS LEVEL</span><button className="active" type="button" onClick={() => toast.info("Access-level permissions are coming soon.")}><AdminIcon name="users" /><p><strong>Editor admin</strong><small>Can view and edit user accounts.</small></p><b><AdminIcon name="check" size={12} /></b></button><button type="button" onClick={() => toast.info("Access-level permissions are coming soon.")}><AdminIcon name="shield" /><p><strong>Viewer admin</strong><small>Can inspect users without making changes.</small></p></button></div>
                    <button className="remove-admin-action" disabled={working} onClick={() => { setEditing(null); void removeAdministrator(editing); }}>Remove administrator access</button>
                    <footer><button className="admin-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="admin-primary" onClick={() => { toast.info("Access-level permissions are coming soon."); setEditing(null); }}>Save access</button></footer>
                </div>
            )}
        </section>
    );
}
