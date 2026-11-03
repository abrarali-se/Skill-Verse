"use client";

import { useEffect, useState } from "react";
import { AUDIT_ACTIONS, type AuditAction } from "@/lib/admin-permissions";
import { AdminIcon, type AdminIconName } from "./admin-icon";

interface AuditRow {
    id: string;
    action: string;
    reason: string | null;
    actor: string;
    target: string;
    createdAt: string;
}

const FILTERS = ["All", "Accounts", "Access", "Admins"] as const;

const TONE_ICONS: Record<string, AdminIconName> = {
    danger: "warning",
    good: "verification",
    neutral: "shield",
};

function describe(action: string) {
    return AUDIT_ACTIONS[action as AuditAction] ?? { label: action.replaceAll("_", " "), category: "Accounts", tone: "neutral" };
}

function formatTime(value: string) {
    return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export function AuditView() {
    const [rows, setRows] = useState<AuditRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
    const visible = rows.filter((row) => filter === "All" || describe(row.action).category === filter);

    useEffect(() => {
        let active = true;

        fetch("/api/admin/audit", { cache: "no-store" })
            .then(async (response) => {
                const body = await response.json().catch(() => null);
                if (!response.ok) throw new Error(body?.error ?? "Unable to load the audit log.");
                if (active) setRows(body as AuditRow[]);
            })
            .catch((loadError: unknown) => {
                if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load the audit log.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    return (
        <section className="ad-card">
            <div className="ad-chips" role="group" aria-label="Filter events">
                {FILTERS.map((item) => (
                    <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
                ))}
            </div>

            {error && <p className="ad-inline-error" role="alert">{error}</p>}

            {loading ? (
                <div className="ad-table-loading" role="status" aria-label="Loading audit log">
                    {[0, 1, 2, 3].map((row) => <span className="sv-skeleton" key={row} />)}
                </div>
            ) : !error && visible.length === 0 ? (
                <div className="ad-empty">
                    <AdminIcon name="audit" size={22} />
                    <strong>No events yet</strong>
                    <p>Actions taken by administrators will appear here.</p>
                </div>
            ) : (
                <ol className="ad-timeline" key={filter}>
                    {visible.map((row, index) => {
                        const details = describe(row.action);

                        return (
                            <li key={row.id} style={{ animationDelay: `${Math.min(index, 10) * 40}ms` }}>
                                <span className="ad-timeline-icon"><AdminIcon name={TONE_ICONS[details.tone] ?? "shield"} size={15} /></span>
                                <div>
                                    <strong>{details.label}</strong>
                                    <small>{row.target} · by {row.actor}</small>
                                    {row.reason && <span className="ad-timeline-reason">{row.reason}</span>}
                                </div>
                                <time dateTime={row.createdAt}>{formatTime(row.createdAt)}</time>
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
}
