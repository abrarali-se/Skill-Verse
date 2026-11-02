"use client";

import { AdminIcon } from "./admin-icon";
import { toast } from "sonner";

export function AuditView() {
    const auditRows = [
        {
            action: "Instructor credentials reviewed",
            target: "Mahnoor Fatima",
            actor: "Saud Khan",
            time: "10 minutes ago",
        },
        {
            action: "Email verification status updated",
            target: "Hamza Tariq",
            actor: "Saud Khan",
            time: "1 hour ago",
        },
        {
            action: "University badge status reviewed",
            target: "Usman Raza",
            actor: "Ayesha Malik",
            time: "3 hours ago",
        },
        {
            action: "Account access restricted",
            target: "Hira Khan",
            actor: "Saud Khan",
            time: "Yesterday",
        },
    ];

    return (
        <section className="management-card audit-view">
            <div className="card-heading audit-heading">
                <div>
                    <h2>Administrator activity</h2>
                    <p>Review administrative account and access events recorded by Skill-Verse.</p>
                </div>
                <button className="export-button self-start sm:self-auto" onClick={() => toast.info("Audit log export is coming soon.")}>
                    Export activity
                </button>
            </div>

            <div className="audit-entries">
                {auditRows.map((row, idx) => (
                    <article key={`${row.action}-${idx}`}>
                        <span className="audit-entry-icon">
                            <AdminIcon name="audit" size={15} />
                        </span>

                        <div className="audit-entry-main">
                            <strong>{row.action}</strong>
                            <span>Target account: {row.target}</span>
                        </div>

                        <span className="audit-entry-actor">Recorded by <b>{row.actor}</b></span>

                        <time>{row.time}</time>
                    </article>
                ))}
            </div>
            <p className="audit-footnote">Audit history is currently a presentation view. Live event storage will be connected when the audit backend is enabled.</p>
        </section>
    );
}