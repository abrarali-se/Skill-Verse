import assert from "node:assert/strict";

import { auditActionDetails, auditActionLabel, filterAuditRows, serializeAuditRows } from "./admin-audit.js";
import { csvCell, serializeCsv } from "./admin-csv.js";
import type { AuditRow } from "./admin-log.js";
import type { PersonRef } from "./admin-moderation.js";
import { transformAdminReports, type ReportRow } from "./admin-report-transform.js";
import { hasAccess, parseAssignableAccess, userActionRefusal } from "./admin-permissions.js";
import {
  filterUserDirectory,
  paginateItems,
  serializeUserDirectory,
  type UserDirectoryExportRecord,
} from "./admin-user-directory.js";

function checkPermissions() {
  assert.equal(hasAccess("viewer", "viewer"), true);
  assert.equal(hasAccess("viewer", "editor"), false);
  assert.equal(hasAccess("viewer", "root"), false);
  assert.equal(hasAccess("editor", "viewer"), true);
  assert.equal(hasAccess("editor", "editor"), true);
  assert.equal(hasAccess("editor", "root"), false);
  assert.equal(hasAccess("root", "viewer"), true);
  assert.equal(hasAccess("root", "editor"), true);
  assert.equal(hasAccess("root", "root"), true);

  assert.equal(parseAssignableAccess("editor"), "editor");
  assert.equal(parseAssignableAccess("root"), "viewer");
  assert.equal(parseAssignableAccess(undefined), "viewer");

  const action = {
    actorId: "editor-1",
    actorAccess: "editor" as const,
    targetId: "user-1",
    targetIsAdmin: false,
    targetIsRoot: false,
  };
  assert.equal(userActionRefusal({ ...action, actorAccess: "viewer" }), "Your access level is view only.");
  assert.equal(userActionRefusal({ ...action, targetId: action.actorId }), "You can't do this to your own account.");
  assert.equal(userActionRefusal({ ...action, targetIsRoot: true }), "The root administrator is protected.");
  assert.equal(
    userActionRefusal({ ...action, targetIsAdmin: true }),
    "Only the root administrator can change another administrator.",
  );
  assert.equal(userActionRefusal({ ...action, actorAccess: "root", targetIsAdmin: true }), null);
}

function checkReportTransformation() {
  const people = new Map<string, PersonRef>([
    ["reporter-1", { id: "reporter-1", name: "Ada", username: "ada" }],
    ["reported-1", { id: "reported-1", name: "Lin", username: "lin" }],
  ]);
  const rows: ReportRow[] = [
    {
      id: "report-1",
      reporter_id: "reporter-1",
      reported_user_id: "reported-1",
      reason_category: "Harassment",
      description: "First report",
      status: "pending",
      reference_type: "conversation",
      reference_id: "conversation-1",
      content_type: "message",
      content_id: "message-1",
      created_at: "2025-01-01T00:00:00.000Z",
      resolved_at: null,
      resolution_note: null,
    },
    {
      id: "report-2",
      reporter_id: "removed-reporter",
      reported_user_id: "reported-1",
      reason_category: "Spam",
      description: null,
      status: "reviewing",
      reference_type: "listing",
      reference_id: "listing-1",
      content_type: "listing",
      content_id: "listing-1",
      created_at: "2025-01-02T00:00:00.000Z",
      resolved_at: null,
      resolution_note: "Under review",
    },
    {
      id: "report-3",
      reporter_id: null,
      reported_user_id: null,
      reason_category: "Other",
      description: null,
      status: "dismissed",
      reference_type: null,
      reference_id: null,
      content_type: null,
      content_id: null,
      created_at: "2025-01-03T00:00:00.000Z",
      resolved_at: "2025-01-04T00:00:00.000Z",
      resolution_note: null,
    },
  ];

  const transformed = transformAdminReports(rows, people, [
    { reported_user_id: "reported-1" },
    { reported_user_id: "reported-1" },
    { reported_user_id: "reported-2" },
  ]);

  assert.equal(transformed.length, 3);
  assert.deepEqual(transformed[0].reporter, people.get("reporter-1"));
  assert.deepEqual(transformed[0].reported, people.get("reported-1"));
  assert.equal(transformed[0].conversationId, "conversation-1");
  assert.equal(transformed[0].messageId, "message-1");
  assert.equal(transformed[0].reportsAgainst, 2);
  assert.equal(transformed[1].reporter.name, "Removed account");
  assert.equal(transformed[1].conversationId, null);
  assert.equal(transformed[1].messageId, null);
  assert.equal(transformed[1].reportsAgainst, 2);
  assert.equal(transformed[2].reporter.id, "");
  assert.equal(transformed[2].reported.name, "Removed account");
  assert.equal(transformed[2].reportsAgainst, 0);
  assert.deepEqual(transformAdminReports([], people, []), []);
}

function checkAuditHelpers() {
  const rows: AuditRow[] = [
    {
      id: "audit-1",
      action: "user_suspended",
      reason: "Repeated abuse",
      actor: "Ada Lovelace",
      target: "Lin Chen",
      createdAt: "2025-01-01T00:00:00.000Z",
    },
    {
      id: "audit-2",
      action: "admin_added",
      reason: null,
      actor: "Grace Hopper",
      target: "New admin",
      createdAt: "2025-01-02T00:00:00.000Z",
    },
    {
      id: "audit-3",
      action: "toString",
      reason: null,
      actor: "System",
      target: "Unknown action",
      createdAt: "2025-01-03T00:00:00.000Z",
    },
  ];

  assert.equal(auditActionDetails("user_suspended")?.category, "Accounts");
  assert.equal(auditActionDetails("toString"), null);
  assert.equal(auditActionLabel("toString"), "toString");
  assert.deepEqual(filterAuditRows(rows, "Accounts", "").map((row) => row.id), ["audit-1"]);
  assert.deepEqual(filterAuditRows(rows, "All", "  ADA  ").map((row) => row.id), ["audit-1"]);
  assert.deepEqual(filterAuditRows(rows, "All", "Repeated abuse").map((row) => row.id), ["audit-1"]);
  assert.deepEqual(filterAuditRows(rows, "All", "toString").map((row) => row.id), ["audit-3"]);
  assert.match(serializeAuditRows(rows), /Account suspended/);
  assert.match(serializeAuditRows(rows), /toString/);
}

function checkCsvAndUserDirectoryHelpers() {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("  =SUM(1,1)"), "\"'  =SUM(1,1)\"");
  assert.equal(
    serializeCsv(["Name"], [["=1+1"], ["a,b"]]),
    '"Name"\n"\'=1+1"\n"a,b"',
  );

  const users: UserDirectoryExportRecord[] = [
    {
      name: "Ada Lovelace",
      email: "ada@example.test",
      role: "Admin",
      status: "Active",
      verified: true,
      profileCompletion: 100,
      trust: 5,
      joined: "2025-01-01",
      activity: "Today",
    },
    {
      name: "Lin Chen",
      email: "lin@example.test",
      role: "User",
      status: "Suspended",
      verified: false,
      profileCompletion: 70,
      trust: 2,
      joined: "2025-01-02",
      activity: "Yesterday",
    },
    {
      name: " =SUM(1,1)",
      email: "formula@example.test",
      role: "User",
      status: "Active",
      verified: false,
      profileCompletion: 40,
      trust: 1,
      joined: "2025-01-03",
      activity: "Never",
    },
  ];

  assert.deepEqual(
    filterUserDirectory(users, { query: "  LIN@EXAMPLE  ", status: "All", role: "All", verified: "All" }).map((user) => user.name),
    ["Lin Chen"],
  );
  assert.deepEqual(
    filterUserDirectory(users, { query: "", status: "Active", role: "User", verified: "Unverified" }).map((user) => user.name),
    [" =SUM(1,1)"],
  );

  const firstPage = paginateItems(users, 1, 2);
  assert.deepEqual(firstPage.items.map((user) => user.name), ["Ada Lovelace", "Lin Chen"]);
  assert.deepEqual([firstPage.page, firstPage.pages, firstPage.start, firstPage.end, firstPage.total], [1, 2, 1, 2, 3]);
  const lastPage = paginateItems(users, 20, 2);
  assert.deepEqual([lastPage.page, lastPage.start, lastPage.end], [2, 3, 3]);
  const emptyPage = paginateItems([], 1, 10);
  assert.deepEqual([emptyPage.page, emptyPage.pages, emptyPage.start, emptyPage.end], [1, 1, 0, 0]);
  assert.throws(() => paginateItems(users, 1, 0), RangeError);
  assert.throws(() => paginateItems(users, 0, 2), RangeError);

  const csv = serializeUserDirectory(users);
  assert.match(csv, /Profile %/);
  assert.match(csv, /"'\u0020=SUM\(1,1\)"/);
}

checkPermissions();
checkReportTransformation();
checkAuditHelpers();
checkCsvAndUserDirectoryHelpers();

console.log("Admin helper checks passed.");
