"use client";

import { useState } from "react";
import { AdminIcon } from "../admin-icon";

export function AdminManagement() {
    const [admins, setAdmins] = useState([
        {
            name: "Abrar Ali",
            email: "abrarali.se@gmail.com",
            initials: "AA",
            role: "Root admin",
            access: "Full platform access",
        },
        {
            name: "Saad Ali",
            email: "itmesaad@gmail.com",
            initials: "SA",
            role: "Administrator",
            access: "Platform administration",
        },
        {
            name: "Muhammad Shameel",
            email: "mshameel946@gmail.com",
            initials: "MS",
            role: "Administrator",
            access: "Platform administration",
        },
    ]);

    return (
        <section className="flex flex-col gap-6">
            {/* Root Admin Hero Banner */}
            <article className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-xl border border-[#cfe1d7] bg-gradient-to-r from-[#e6f4ec]/90 to-white/95 dark:from-[#112d1f]/40 dark:to-auth-surface/40 p-6 shadow-xs">
                <div className="flex items-center gap-5">
                    <div className="grid size-12 place-items-center rounded-xl bg-auth-primary text-white shadow-md">
                        <AdminIcon name="shield" size={22} />
                    </div>
                    <div>
                        <span className="text-[9px] font-extrabold tracking-widest text-auth-primary uppercase">
                            ROOT ADMINISTRATOR
                        </span>
                        <h2 className="mt-1 font-heading text-lg font-black text-auth-foreground">
                            Abrar Ali
                        </h2>
                        <p className="text-[11px] text-auth-muted mt-0.5">
                            Locked primary administrator for the Skill-Verse admin panel.
                        </p>
                    </div>
                </div>
                <span className="inline-flex self-start md:self-auto items-center gap-1 px-3 py-1 rounded-full bg-[#e2f1e9] dark:bg-[#1a3a2a] text-[#2d7550] dark:text-[#8ed3ac] text-[9px] font-bold uppercase">
                    <AdminIcon name="check" size={11} /> Locked Root Account
                </span>
            </article>

            {/* Directory Management List Card */}
            <section className="overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 border-b border-auth-border">
                    <div>
                        <h2 className="font-heading text-base font-black text-auth-foreground">
                            Security Operators
                        </h2>
                        <p className="text-[11px] text-auth-muted mt-0.5">
                            Student administrators configured for this UI preview.
                        </p>
                    </div>
                    <button className="h-9 px-4 rounded-lg bg-auth-primary hover:bg-auth-primary-hover text-white text-[10px] font-bold shadow-sm transition-all duration-150">
                        Add administrator
                    </button>
                </div>

                <div className="divide-y divide-auth-border/60">
                    {admins.map((admin, idx) => (
                        <article
                            key={admin.email}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-auth-surface-muted/30 transition-colors duration-150"
                        >
                            <div className="flex items-center gap-4">
                                <span className="grid size-9 place-items-center rounded-lg bg-[#dcefe4] text-auth-primary text-[10px] font-extrabold">
                                    {admin.initials}
                                </span>
                                <div className="flex flex-col">
                                    <strong className="text-[12px] font-extrabold text-auth-foreground">
                                        {admin.name}
                                    </strong>
                                    <span className="text-[10px] text-auth-muted">{admin.email}</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-8">
                                <div className="flex flex-col sm:text-right">
                                    <span className="text-[11px] font-bold text-auth-foreground">
                                        {admin.role}
                                    </span>
                                    <span className="text-[9px] text-auth-subtle mt-0.5">{admin.access}</span>
                                </div>

                                {idx === 0 ? (
                                    <span className="text-[10px] text-auth-subtle font-extrabold px-3 py-1.5 bg-auth-surface-muted rounded-lg select-none">
                                        Locked
                                    </span>
                                ) : (
                                    <button
                                        className="h-[28px] px-3.5 rounded-md border border-auth-border bg-auth-surface text-[10px] font-extrabold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50 dark:text-red-300 dark:hover:border-red-900 dark:hover:bg-red-950/30"
                                        onClick={() => setAdmins((current) => current.filter((item) => item.email !== admin.email))}
                                        type="button"
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            {/* Auxiliary permission guidelines */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                    {
                        title: "User manager system",
                        icon: "users" as const,
                        desc: "Authorized to view identities, toggle user badges, and clear verify flows.",
                    },
                    {
                        title: "Support moderator system",
                        icon: "shield" as const,
                        desc: "Responsible for evaluating user reports, handling bans, and blocking content.",
                    },
                    {
                        title: "Read-only auditor tool",
                        icon: "audit" as const,
                        desc: "Provides standard analyst viewing of security metrics and system logs.",
                    },
                ].map((role) => (
                    <article
                        key={role.title}
                        className="flex gap-4 p-4 rounded-xl border border-auth-border bg-auth-surface/80 shadow-xs"
                    >
                        <span className="text-auth-primary mt-0.5">
                            <AdminIcon name={role.icon} size={18} />
                        </span>
                        <div>
                            <strong className="text-[11px] font-extrabold text-auth-foreground">
                                {role.title}
                            </strong>
                            <p className="text-[10px] text-auth-subtle leading-relaxed mt-1">
                                {role.desc}
                            </p>
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}