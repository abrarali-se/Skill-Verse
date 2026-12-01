# Admin panel

The admin panel lives at `/admin`. Its pages are in `app/(admin)/admin/`, its screens in
`modules/admin/components/`, and its API in `app/api/admin/`.

## Getting access

An account can open the admin panel when:

1. its `role` in the `profiles` table is `admin`, and
2. when `ADMIN_REQUIRE_MFA=true`, it has signed in with two-factor authentication (AAL2).

The account whose email matches `ROOT_ADMIN_EMAIL` is the **root administrator**. If that
variable is empty, nobody has root access.

## Access levels

Defined in `modules/admin/lib/permissions.ts`.

| Level | Label | Can |
|---|---|---|
| `root` | Full access | Everything, including adding, changing and removing other administrators |
| `editor` | Editor | View everything, suspend or reinstate members, end sessions, moderate content |
| `viewer` | Viewer | Read only: users, content and the audit log |

An admin with no stored level is treated as `viewer`, so a missing value never grants more.

Extra rules for actions on another account:

- Nobody can act on their own account from the users list.
- The root administrator can't be changed by anyone.
- Only root can change another administrator.

**The API routes enforce these rules** with `requireAdmin("viewer" | "editor" | "root")` in
`modules/admin/server/admin-auth.ts`. The UI only hides buttons that would be refused.

### How the check stays fast

Each admin screen makes several API calls, and checking an admin needs two lookups (the session
with the auth server and the role in `profiles`). So:

- The session token's signature is checked locally first, at no cost.
- The two lookups run at the same time.
- A session that passed is trusted for **30 seconds**. Removing someone's admin role or ending their
  session takes effect within that time.
- With `ADMIN_REQUIRE_MFA=true` nothing is cached: every call checks two-factor sign-in again.

## Pages

| Section | Page | URL |
|---|---|---|
| | Overview | `/admin` |
| User management | Users | `/admin/users` |
| | User detail (profile, activity, Trust Score) | `/admin/users/[id]` |
| | Activity logs | `/admin/users/activity` |
| | Help requests | `/admin/users/requests` |
| Peer-to-peer | Skill listings | `/admin/peer/listings` |
| | Swap requests | `/admin/peer/swaps` |
| | Swap sessions | `/admin/peer/sessions` |
| | Skill catalog | `/admin/peer/catalog` |
| | AI assistant (settings and usage) | `/admin/ai` |
| Trust and safety | Reports | `/admin/safety/reports` |
| | Conversations | `/admin/safety/chats` |
| Administration | Admins and access | `/admin/administrators` |
| | Audit log | `/admin/logs` |
| | My account | `/admin/account` |

To add a page, add one line to `NAV_SECTIONS` in `modules/admin/components/shell/nav-config.ts`.

## Moderation actions

| Action | Minimum level |
|---|---|
| Suspend or reinstate a member | editor |
| End all of a member's sessions (sign out everywhere) | editor |
| Delete a member | editor |
| Take down or restore a skill listing | editor |
| Cancel a swap or a swap session | editor |
| Add or change catalog skills and categories | editor |
| Pause or resume a chat, remove a message | editor |
| Change a report's status, warn a member | editor |
| Adjust or recalculate a Trust Score | editor |
| Answer a help request | editor |
| Email one member from the team address | editor |
| Turn the AI assistant or notes on and off, set daily limits | editor |
| Export a table to a file | viewer |
| Add, change or remove administrators | root |

## Recommended moderation workflow

1. Open the member, listing, report or chat from the relevant queue and review its history.
2. Confirm the action is supported by the report details and the minimum access level.
3. Apply the smallest action that resolves the issue: warn, remove content, pause a chat or
  suspend the account.
4. Add a clear reason when the action supports one, so another administrator can understand it.
5. Confirm the action appears in the audit log and check any resulting notification or email.

Avoid deleting records when a supported archive, pause or status change preserves useful history.
Do not copy private chat content into external notes. Opening a reported conversation is itself
audited.

## Exports

Tables in the admin panel can be exported as **CSV, Excel (.xlsx), PDF or JSON** from the export menu. The file is made **in the
admin's browser** from data they can already see; the server only records the export in the
audit log (`POST /api/admin/exports`). Column choices are in `modules/admin/lib/export-columns.ts`.

## Emailing a member

From a member's page, an editor can write to them (`POST /api/admin/users/[id]/email`). The mail
is sent from the team address and recorded in the audit log. See [email.md](email.md).

## Audit log

Every admin action is written to the audit log (`modules/admin/server/admin-log.ts`) and shown
at `/admin/logs`. Actions are grouped into five categories:

- **Accounts** suspended, reinstated, deleted, help request answered, email sent to a member
- **Access** all sessions ended, data exported
- **Admins** added, access changed, removed, password changed
- **Content** listings, swaps, sessions, catalog and AI settings changes
- **Safety** chats paused or resumed, reports, warnings, removed messages, Trust Score changes

Opening a reported chat is logged too, so admins can't read private chats unnoticed.

The full list of actions and their labels is `AUDIT_ACTIONS` in `modules/admin/lib/permissions.ts`.

## Trust Score

Admins can see how a member's Trust Score was worked out and adjust it, with a reason, from
the user detail page. How the score is calculated is in
[shared/trust/README.md](../shared/trust/README.md).
