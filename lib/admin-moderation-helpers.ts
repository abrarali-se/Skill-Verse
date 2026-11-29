import { REPORT_REASONS } from "./chat.js";

export type ReportStatusFilter = "Open" | "Resolved" | "Dismissed" | "All";
export type ConversationStateFilter = "all" | "active" | "paused" | "reported";

interface ReportFilterRecord {
  status: "pending" | "reviewing" | "resolved" | "dismissed";
  reason: string;
  reported: { name: string };
  reporter: { name: string };
}

interface ConversationFilterRecord {
  state: "active" | "ended" | "paused";
  openReports: number;
  people: readonly { name: string; username: string }[];
}

/** Returns the configured report reason label, or leaves unknown stored reasons readable. */
export function reportReasonLabel(value: string): string {
  return REPORT_REASONS.find((item) => item.value === value)?.label ?? value;
}

/**
 * Filters the reports returned by the selected API status tab and searches names and reason labels.
 * The result retains endpoint order (oldest open report first, newest first for other tabs).
 */
export function filterAdminReports<T extends ReportFilterRecord>(
  rows: readonly T[],
  status: ReportStatusFilter,
  query: string,
): T[] {
  const search = query.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesStatus =
      status === "All" ||
      (status === "Open" && (row.status === "pending" || row.status === "reviewing")) ||
      (status === "Resolved" && row.status === "resolved") ||
      (status === "Dismissed" && row.status === "dismissed");
    const searchable = `${row.reported.name} ${row.reporter.name} ${reportReasonLabel(row.reason)}`.toLowerCase();

    return matchesStatus && (!search || searchable.includes(search));
  });
}

/**
 * Applies the conversations tab and member search to the endpoint's rows without reordering them.
 * "Reported" means at least one pending or reviewing report is attached to the conversation.
 */
export function filterAdminConversations<T extends ConversationFilterRecord>(
  rows: readonly T[],
  state: ConversationStateFilter,
  query: string,
): T[] {
  const search = query.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesState =
      state === "all" ||
      (state === "active" && row.state === "active") ||
      (state === "paused" && row.state === "paused") ||
      (state === "reported" && row.openReports > 0);
    const searchable = row.people.map((person) => `${person.name} ${person.username}`).join(" ").toLowerCase();

    return matchesState && (!search || searchable.includes(search));
  });
}

/** Validates the trimmed warning sent to the API, which requires 10–500 characters. */
export function validateWarningMessage(value: string): string | null {
  const message = value.trim();
  if (message.length < 10) return "Write at least 10 characters for the warning.";
  if (message.length > 500) return "Keep the warning to 500 characters or fewer.";
  return null;
}
