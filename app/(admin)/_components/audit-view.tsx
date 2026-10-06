"use client";

import { AdminIcon } from "./admin-icon";

export function AuditView() {
    const auditRows = [
        {
            action: "Instructor credentials approved",
            target: "Mahnoor Fatima",
            actor: "Saud Khan",
            time: "10 min ago",
        },
        {
            action: "Account verification status reinstated",
            target: "Hamza Tariq",
            actor: "Saud Khan",
            time: "1 hr ago",
        },
        {
            action: "University badge status revoked",
            target: "Usman Raza",
            actor: "Ayesha Malik",
            time: "3 hr ago",
        },
        {
            action: "Account access suspended",
            target: "Hira Khan",
            actor: "Saud Khan",
            time: "Yesterday",
        },
    ];

    return (
        <section className="overflow-hidden rounded-xl border border-auth-border bg-auth-surface shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-5 border-b border-auth-border bg-auth-surface">
                <div>
                    <h2 className="font-heading text-base font-black text-auth-foreground">
                        Admin Action History Log
                    </h2>
                    <p className="text-[11px] text-auth-muted mt-0.5">
                        A permanent and immutable ledger of database write actions processed by authorized administrators.
                    </p>
                </div>
                <button className="self-start sm:self-auto h-8 px-3.5 rounded-lg border border-auth-border bg-auth-surface hover:bg-auth-surface-muted text-[10px] font-bold transition-all">
                    Export system log
                </button>
            </div>

            <div className="divide-y divide-auth-border/60">
                {auditRows.map((row, idx) => (
                    <article
                        key={`${row.action}-${idx}`}
                        className="flex flex-col sm:grid sm:grid-cols-[auto_1.5fr_1fr_auto] items-start sm:items-center gap-4 p-5 hover:bg-auth-surface-muted/20 transition-colors"
                    >
                        <span className="grid size-[34px] place-items-center rounded-lg bg-[#e8f3ed] text-auth-primary">
                            <AdminIcon name="audit" size={15} />
                        </span>

                        <div className="flex flex-col">
                            <strong className="text-[12px] font-extrabold text-auth-foreground">
                                {row.action}
                            </strong>
                            <span className="text-[10px] text-auth-subtle">Target account: {row.target}</span>
                        </div>

                        <span className="text-[11px] font-medium text-auth-muted">
                            By administrator <b className="font-bold text-auth-foreground">{row.actor}</b>
                        </span>

                        <time className="text-[10px] font-semibold text-auth-subtle self-end sm:self-auto">
                            {row.time}
                        </time>
                    </article>
                ))}
            </div>
        </section>
    );
}