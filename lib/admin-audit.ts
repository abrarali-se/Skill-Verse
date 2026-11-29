import type { AuditRow } from "./admin-log.js";
import { serializeCsv } from "./admin-csv.js";
import { AUDIT_ACTIONS, type AuditAction, type AuditCategory } from "./admin-permissions.js";

export type AuditFilter = "All" | AuditCategory;

function isAuditAction(action: string): action is AuditAction {
  return Object.prototype.hasOwnProperty.call(AUDIT_ACTIONS, action);
}

/** Returns metadata only for known own audit-action keys; unknown stored actions stay displayable. */
export function auditActionDetails(action: string): (typeof AUDIT_ACTIONS)[AuditAction] | null {
  return isAuditAction(action) ? AUDIT_ACTIONS[action] : null;
}

/** Uses the configured label when known and falls back to the stored action string. */
export function auditActionLabel(action: string): string {
  return auditActionDetails(action)?.label ?? action;
}

/** Applies category and text filters to the audit rows already loaded by the view. */
export function filterAuditRows(rows: readonly AuditRow[], filter: AuditFilter, query: string): AuditRow[] {
  const search = query.trim().toLowerCase();

  return rows.filter((row) => {
    const action = auditActionDetails(row.action);
    const inCategory = filter === "All" || action?.category === filter;
    const searchable = `${action?.label ?? row.action} ${row.actor} ${row.target} ${row.reason ?? ""}`.toLowerCase();

    return inCategory && (!search || searchable.includes(search));
  });
}

/** Serializes only the supplied, already-loaded audit rows for export. */
export function serializeAuditRows(rows: readonly AuditRow[]): string {
  const headers = ["Timestamp", "Action", "Action code", "Administrator", "Target", "Reason"];
  const values = rows.map((row) => [
    row.createdAt,
    auditActionLabel(row.action),
    row.action,
    row.actor,
    row.target,
    row.reason ?? "",
  ]);

  return serializeCsv(headers, values);
}
