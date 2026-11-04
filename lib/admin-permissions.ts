/**
 * Administrator access rules, shared by the API routes and the admin UI.
 * The API routes are what enforce them. The UI only hides what would be refused.
 *
 * - root: everything, including managing other administrators.
 * - editor: view users and manage regular user accounts.
 * - viewer: read-only.
 */

export type AdminAccess = "root" | "editor" | "viewer";
export type AssignableAccess = Exclude<AdminAccess, "root">;

const RANK: Record<AdminAccess, number> = { viewer: 0, editor: 1, root: 2 };

export const ACCESS_LABELS: Record<AdminAccess, string> = {
  root: "Full access",
  editor: "Editor",
  viewer: "Viewer",
};

export const ACCESS_DESCRIPTIONS: Record<AssignableAccess, string> = {
  editor: "Can view users, suspend or reinstate accounts, and end sessions.",
  viewer: "Can view users and the audit log, but can't change anything.",
};

export function hasAccess(access: AdminAccess, minimum: AdminAccess) {
  return RANK[access] >= RANK[minimum];
}

/** An admin with no stored level is read-only, so a missing value never grants more. */
export function parseAssignableAccess(value: unknown): AssignableAccess {
  return value === "editor" ? "editor" : "viewer";
}

export interface UserActionContext {
  actorId: string;
  actorAccess: AdminAccess;
  targetId: string;
  targetIsAdmin: boolean;
  targetIsRoot: boolean;
}

/** Returns why an action on another account is refused, or null when it is allowed. */
export function userActionRefusal({ actorId, actorAccess, targetId, targetIsAdmin, targetIsRoot }: UserActionContext) {
  if (!hasAccess(actorAccess, "editor")) return "Your access level is view only.";
  if (targetId === actorId) return "You can't do this to your own account.";
  if (targetIsRoot) return "The root administrator is protected.";
  if (targetIsAdmin && actorAccess !== "root") return "Only the root administrator can change another administrator.";
  return null;
}

export type AuditCategory = "Accounts" | "Access" | "Admins";

export const AUDIT_ACTIONS = {
  user_suspended: { label: "Account suspended", category: "Accounts", tone: "danger" },
  user_reinstated: { label: "Account reinstated", category: "Accounts", tone: "good" },
  user_deleted: { label: "Account deleted", category: "Accounts", tone: "danger" },
  sessions_ended: { label: "All sessions ended", category: "Access", tone: "neutral" },
  admin_added: { label: "Administrator added", category: "Admins", tone: "good" },
  admin_access_changed: { label: "Administrator access changed", category: "Admins", tone: "neutral" },
  admin_removed: { label: "Administrator removed", category: "Admins", tone: "danger" },
  admin_password_changed: { label: "Administrator changed their password", category: "Admins", tone: "neutral" },
} as const satisfies Record<string, { label: string; category: AuditCategory; tone: string }>;

export type AuditAction = keyof typeof AUDIT_ACTIONS;
