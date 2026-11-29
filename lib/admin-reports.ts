import type { AdminReport } from "@/lib/admin-moderation";
import { personRefs } from "@/lib/admin-moderation-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { transformAdminReports, type ReportRow } from "@/lib/admin-report-transform";

type Service = ReturnType<typeof createAdminClient>;

export type { ReportRow } from "@/lib/admin-report-transform";

export const REPORT_COLUMNS =
  "id, reporter_id, reported_user_id, reason_category, description, status, reference_type, reference_id, content_type, content_id, created_at, resolved_at, resolution_note";

/**
 * Enriches rows with person references and per-target report totals.
 * Totals use the aggregation query's rows, including reports outside this page; missing people use the removed-account fallback.
 */
export async function toAdminReports(service: Service, rows: ReportRow[]): Promise<AdminReport[]> {
  if (rows.length === 0) return [];

  const reportedIds = [...new Set(rows.map((row) => row.reported_user_id).filter(Boolean) as string[])];
  const [people, { data: against }] = await Promise.all([
    personRefs(service, rows.flatMap((row) => [row.reporter_id, row.reported_user_id])),
    service.from("reports").select("reported_user_id").in("reported_user_id", reportedIds),
  ]);

  return transformAdminReports(rows, people, against ?? []);
}
