import type { AdminReport, PersonRef, ReportStatus } from "./admin-moderation.js";

export interface ReportRow {
  id: string;
  reporter_id: string | null;
  reported_user_id: string | null;
  reason_category: string;
  description: string | null;
  status: ReportStatus;
  reference_type: string | null;
  reference_id: string | null;
  content_type: string | null;
  content_id: string | null;
  created_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
}

export interface ReportCountRow {
  reported_user_id: string | null;
}

function personOrRemoved(people: ReadonlyMap<string, PersonRef>, id: string | null): PersonRef {
  return (id ? people.get(id) : undefined) ?? { id: id ?? "", name: "Removed account", username: "" };
}

/** Maps report rows to admin records, resolving missing people and counting reports per target. */
export function transformAdminReports(
  rows: readonly ReportRow[],
  people: ReadonlyMap<string, PersonRef>,
  reportCounts: readonly ReportCountRow[],
): AdminReport[] {
  const countsByReportedUser = new Map<string | null, number>();
  for (const { reported_user_id } of reportCounts) {
    countsByReportedUser.set(reported_user_id, (countsByReportedUser.get(reported_user_id) ?? 0) + 1);
  }

  return rows.map((row) => ({
    id: row.id,
    reporter: personOrRemoved(people, row.reporter_id),
    reported: personOrRemoved(people, row.reported_user_id),
    reason: row.reason_category,
    description: row.description,
    status: row.status,
    conversationId: row.reference_type === "conversation" ? row.reference_id : null,
    messageId: row.content_type === "message" ? row.content_id : null,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    resolutionNote: row.resolution_note,
    reportsAgainst: countsByReportedUser.get(row.reported_user_id) ?? 0,
  }));
}
