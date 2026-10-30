"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminIcon } from "../admin-icon";

interface AdminRecord {
    id: string;
    name: string;
    email: string;
    initials: string;
    isRoot: boolean;
}

interface AdminManagementProps {
    onAdministratorChanged: (change: { userId?: string; email?: string; role: "User" | "Admin" }, options?: { refresh?: boolean }) => Promise<void>;
}

export function AdminManagement({ onAdministratorChanged }: AdminManagementProps) {
    const [admins, setAdmins] = useState<AdminRecord[]>([]);
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [working, setWorking] = useState(false);
    const [showAdd, setShowAdd] = useState(false);

    const loadAdmins = useCallback(async () => {
        const response = await fetch("/api/admin/administrators");
        const body = await response.json().catch(() => null);
        if (!response.ok) throw new Error(body?.error ?? "Unable to load administrators.");
        setAdmins(body as AdminRecord[]);
    }, []);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            loadAdmins().catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load administrators."));
        }, 0);
        return () => window.clearTimeout(timer);
    }, [loadAdmins]);

    async function addAdministrator() {
        setWorking(true);
        setError("");
        const change = { email: email.trim(), role: "Admin" as const };
        try {
            await onAdministratorChanged(change, { refresh: false });
            const response = await fetch("/api/admin/administrators", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: change.email }),
            });
            const body = await response.json().catch(() => null);
            if (!response.ok) throw new Error(body?.error ?? "Unable to add administrator.");
            await onAdministratorChanged(change);
            setEmail("");
            setShowAdd(false);
            await loadAdmins();
        } catch (actionError) {
            await onAdministratorChanged({ email: change.email, role: "User" }).catch(() => undefined);
            setError(actionError instanceof Error ? actionError.message : "Unable to add administrator.");
        } finally {
            setWorking(false);
        }
    }

    async function removeAdministrator(admin: AdminRecord) {
        setWorking(true);
        setError("");
        const change = { userId: admin.id, role: "User" as const };
        try {
            await onAdministratorChanged(change, { refresh: false });
            const response = await fetch("/api/admin/administrators", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: change.userId }),
            });
            const body = await response.json().catch(() => null);
            if (!response.ok) throw new Error(body?.error ?? "Unable to remove administrator.");
            await onAdministratorChanged(change);
            await loadAdmins();
        } catch (actionError) {
            await onAdministratorChanged({ userId: change.userId, role: "Admin" }).catch(() => undefined);
            setError(actionError instanceof Error ? actionError.message : "Unable to remove administrator.");
        } finally {
            setWorking(false);
        }
    }

    const rootAdmin = admins.find((admin) => admin.isRoot);

    return (
        <section className="flex flex-col gap-6">
            <article className="flex flex-col justify-between gap-6 rounded-xl border border-[#cfe1d7] bg-gradient-to-r from-[#e6f4ec]/90 to-white/95 p-6 shadow-xs dark:from-[#112d1f]/40 dark:to-auth-surface/40 md:flex-row md:items-center">
                <div className="flex items-center gap-5">
                    <div className="grid size-12 place-items-center rounded-xl bg-auth-primary text-white shadow-md"><AdminIcon name="shield" size={22} /></div>
                    <div>
                        <span className="text-[9px] font-extrabold uppercase tracking-widest text-auth-primary">ROOT ADMINISTRATOR</span>
                        <h2 className="mt-1 font-heading text-lg font-black text-auth-foreground">{rootAdmin?.name ?? "Not configured"}</h2>
                        <p className="mt-0.5 text-[11px] text-auth-muted">{rootAdmin?.email ?? "Set ROOT_ADMIN_EMAIL to configure the protected account."}</p>
                    </div>
                </div>
                <span className="inline-flex items-center gap-1 self-start rounded-full bg-[#e2f1e9] px-3 py-1 text-[9px] font-bold uppercase text-[#2d7550] dark:bg-[#1a3a2a] dark:text-[#8ed3ac] md:self-auto"><AdminIcon name="check" size={11} /> Locked Root Account</span>
            </article>

            <section className="overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-auth-border p-5 sm:flex-row sm:items-center">
                    <div><h2 className="font-heading text-base font-black text-auth-foreground">Security Operators</h2><p className="mt-0.5 text-[11px] text-auth-muted">Administrators with live Supabase access.</p></div>
                    <button className="h-9 rounded-lg bg-auth-primary px-4 text-[10px] font-bold text-white shadow-sm transition-all hover:bg-auth-primary-hover" onClick={() => setShowAdd(true)} type="button">Add administrator</button>
                </div>
                {error && <p className="border-b border-red-200 bg-red-50 px-5 py-3 text-xs text-red-700">{error}</p>}
                <div className="divide-y divide-auth-border/60">
                    {admins.map((admin) => (
                        <article key={admin.id} className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-auth-surface-muted/30 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-4"><span className="grid size-9 place-items-center rounded-lg bg-[#dcefe4] text-[10px] font-extrabold text-auth-primary">{admin.initials}</span><div className="flex flex-col"><strong className="text-[12px] font-extrabold text-auth-foreground">{admin.name}</strong><span className="text-[10px] text-auth-muted">{admin.email}</span></div></div>
                            <div className="flex items-center justify-between gap-8 sm:justify-end"><div className="flex flex-col sm:text-right"><span className="text-[11px] font-bold text-auth-foreground">{admin.isRoot ? "Root admin" : "Administrator"}</span><span className="mt-0.5 text-[9px] text-auth-subtle">{admin.isRoot ? "Full platform access" : "Platform administration"}</span></div>{admin.isRoot ? <span className="select-none rounded-lg bg-auth-surface-muted px-3 py-1.5 text-[10px] font-extrabold text-auth-subtle">Locked</span> : <button disabled={working} className="h-[28px] rounded-md border border-auth-border bg-auth-surface px-3.5 text-[10px] font-extrabold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-50 dark:text-red-300 dark:hover:border-red-900 dark:hover:bg-red-950/30" onClick={() => void removeAdministrator(admin)} type="button">Remove</button>}</div>
                        </article>
                    ))}
                </div>
            </section>

            {showAdd && <div className="rounded-xl border border-auth-border bg-auth-surface p-5 shadow-sm"><label className="block text-xs font-bold text-auth-foreground" htmlFor="admin-email">Existing user email</label><div className="mt-2 flex flex-col gap-2 sm:flex-row"><input autoFocus className="h-9 flex-1 rounded-lg border border-auth-border bg-auth-surface px-3 text-xs outline-none focus:border-auth-primary" id="admin-email" onChange={(event) => setEmail(event.target.value)} placeholder="user@example.com" type="email" value={email} /><button disabled={working || !email.trim()} className="h-9 rounded-lg bg-auth-primary px-4 text-xs font-bold text-white disabled:opacity-50" onClick={() => void addAdministrator()} type="button">Promote user</button><button className="h-9 rounded-lg border border-auth-border px-4 text-xs font-bold text-auth-secondary-foreground" onClick={() => setShowAdd(false)} type="button">Cancel</button></div></div>}
        </section>
    );
}
