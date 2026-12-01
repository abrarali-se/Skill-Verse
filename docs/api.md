# API reference

All API routes live in `app/api/`. Folders in brackets don't appear in the URL, so
`app/api/(peer-to-peer)/swaps/route.ts` is served at `/api/swaps`.

## Conventions

- Requests and responses are JSON.
- Every route checks who is signed in from the Supabase session cookie. Member routes
  return `401` when signed out; admin routes also return `403` without the required level.
- Request bodies are validated with zod. Invalid input returns `400`.
- Busy routes are rate limited and return `429` when the limit is hit.
- Database writes happen on the server with the service role client.

### Status and error responses

Routes use these status codes consistently:

| Status | Meaning | Typical response |
|---|---|---|
| `200` | A read or update succeeded | JSON result or updated resource |
| `201` | A new resource was created | The created resource or its id |
| `204` | A delete or empty update succeeded | No response body |
| `400` | The request body or query string is invalid | A safe validation message |
| `401` | No valid member session exists | The client should send the user to sign in |
| `403` | The session exists but lacks permission | Do not retry without changing permissions |
| `404` | The resource is missing or not visible to this member | Treat it as unavailable |
| `409` | The request conflicts with current state | Refresh the resource before retrying |
| `429` | A rate limit was reached | Wait for the limit window to pass |
| `500` | An unexpected server failure | Show a generic error and log the request context server-side |

Error responses must not expose service-role keys, database error details, or whether another
person's private resource exists. Client code should use the shared fetch helpers in `lib/api/`
so session expiry and common error handling stay consistent.

## Auth

| Method | Path | What it does |
|---|---|---|
| GET | `/api/auth/account-check?email=` | Whether an email is free, already used (password or Google), or waiting for verification |
| POST | `/api/auth/signup` | Creates an account and sends the confirmation email |
| POST | `/api/auth/login` | Signs in with email and password; locks the account for 15 minutes after 5 failed attempts |
| POST | `/api/auth/clear-lockout` | Lifts a login lockout once a password reset is completed |
| GET | `/callback` | OAuth (Google) and email link callback |
| GET | `/confirm` | Confirms an email address from the link in the email |

## Me (the signed-in member)

| Method | Path | What it does |
|---|---|---|
| GET | `/api/me/overview` | Dashboard data |
| PATCH, PUT | `/api/me/profile` | Updates the profile |
| GET | `/api/me/username` | Checks if a username is free |
| POST, PUT | `/api/me/banner` | POST gets a one-time upload link (PNG, JPG or WebP, up to 4 MB); PUT sets or removes the banner |
| GET, PATCH | `/api/me/portfolio` | Reads or updates portfolio items and links |
| GET, PATCH | `/api/me/preferences` | Reads or updates preferences (visibility, notifications, time zone) |
| POST | `/api/me/password` | Changes the password |
| GET, DELETE | `/api/me/sessions` | Lists signed-in devices, signs out another device |
| GET, PATCH | `/api/me/notifications` | Lists notifications, marks them read |
| POST | `/api/me/presence` | Updates online status |
| POST | `/api/me/onboarding` | Saves the welcome steps |
| GET, POST | `/api/me/support` | Lists or sends help requests to the Skill-Verse team |
| GET | `/api/me/blocks` | People I've blocked, so I can unblock them |
| POST | `/api/reports` | Reports a member, chat or message |
| * | `/api/uploadthing` | UploadThing upload endpoint (profile photos, chat images) |

## Skill swaps

| Method | Path | What it does |
|---|---|---|
| GET, POST | `/api/me/skills` | Lists my skill posts, creates one |
| GET, PATCH, DELETE | `/api/me/skills/[id]` | Reads, edits or archives a post |
| POST | `/api/me/skills/[id]/restore` | Restores an archived post |
| GET | `/api/me/skills/catalog` | Skill catalog for the post form |
| GET | `/api/explore` | Live posts, cursor paged |
| GET | `/api/explore/[id]` | One live post with its owner; opening someone else's post counts as a view |
| GET | `/api/matches` | Ranked matches for me |
| GET | `/api/people/[id]` | A member's public profile |
| POST, DELETE | `/api/people/[id]/block` | Blocks or unblocks a member |
| GET, POST | `/api/swaps` | Lists my swaps, sends a swap request |
| PATCH | `/api/swaps/[id]` | Accepts, rejects, ignores, cancels, pauses, resumes or restarts a swap |
| GET | `/api/sessions` | All my swap sessions |

## Chat

| Method | Path | What it does |
|---|---|---|
| GET | `/api/chat` | My conversations (inbox) |
| GET | `/api/chat/[id]` | One conversation with its latest messages; `?before=` loads older ones |
| POST, PATCH, DELETE | `/api/chat/[id]/messages` | Sends, edits or deletes a message |
| GET, POST | `/api/chat/[id]/message-actions` | GET lists my starred messages; POST reacts, pins or stars |
| POST | `/api/chat/[id]/receipts` | Marks messages as read |
| POST | `/api/chat/delivered` | Marks messages as delivered |
| POST | `/api/chat/[id]/upload` | Gets a one-time upload link for a chat photo |
| GET | `/api/chat/[id]/media` | Photos, links and code shared in the chat |
| GET, POST, PATCH | `/api/chat/[id]/room` | Swap room. POST adds a goal, proposes a session or saves a review; PATCH ticks or removes a goal, or accepts, declines, cancels or completes a session |

## AI in chats

See [ai-assistant.md](ai-assistant.md).

| Method | Path | What it does |
|---|---|---|
| GET, POST | `/api/chat/[id]/ai` | My private questions, notes and limits / ask a question |
| POST, DELETE | `/api/chat/[id]/ai/[itemId]` | Shares a private answer into the chat / deletes an answer or note |
| POST | `/api/chat/[id]/ai/notes` | Writes study notes from the chat |

## Scheduled jobs

| Method | Path | What it does |
|---|---|---|
| GET | `/api/cron/session-reminders` | Sends session reminder emails. Needs `Authorization: Bearer <CRON_SECRET>`; runs every 5 minutes |

## Calls

| Method | Path | What it does |
|---|---|---|
| GET | `/api/calls/[id]` | Room name and signed pass for a call |
| POST | `/api/calls/[id]/ring` | Rings the partner |

## Admin

Every admin route calls `requireAdmin(level)`. The level is the minimum needed.

| Method | Path | Level | What it does |
|---|---|---|---|
| GET | `/api/admin/session` | any admin | Confirms admin sign-in and whether MFA is required |
| GET | `/api/admin/overview` | viewer | Overview numbers |
| GET, PUT, PATCH | `/api/admin/profile` | viewer | The admin's own profile |
| POST | `/api/admin/account/password` | viewer | Changes the admin's own password |
| GET | `/api/admin/notifications` | viewer | Admin notifications |
| GET | `/api/admin/users` | viewer | Member list |
| GET, DELETE | `/api/admin/users/[id]` | viewer / editor | Member detail, delete member |
| GET | `/api/admin/users/[id]/activity` | viewer | A member's activity |
| GET, PATCH | `/api/admin/users/[id]/trust` | viewer / editor | Trust Score history, adjust or recalculate |
| PATCH | `/api/admin/users/status` | editor | Suspends or reinstates members |
| POST | `/api/admin/users/reset-sessions` | editor | Signs members out everywhere |
| GET | `/api/admin/activity` | viewer | Activity log across members |
| GET | `/api/admin/requests` | viewer | Help requests |
| PATCH | `/api/admin/requests/[id]` | editor | Answers a help request |
| GET | `/api/admin/listings` | viewer | Skill posts |
| PATCH | `/api/admin/listings/[id]` | editor | Takes down or restores a post |
| GET | `/api/admin/swaps` | viewer | Swap requests |
| PATCH | `/api/admin/swaps/[id]` | editor | Cancels a swap |
| GET | `/api/admin/sessions` | viewer | Swap sessions |
| PATCH | `/api/admin/sessions/[id]` | editor | Cancels a session |
| GET, POST | `/api/admin/catalog` | viewer / editor | Skill catalog, adds a skill or category |
| PATCH | `/api/admin/catalog/skills/[id]` | editor | Edits a catalog skill |
| PATCH | `/api/admin/catalog/categories/[id]` | editor | Edits a category |
| GET | `/api/admin/reports` | viewer | Reports queue |
| GET, PATCH | `/api/admin/reports/[id]` | viewer / editor | Report detail, changes status, warns |
| GET | `/api/admin/chats` | viewer | Conversations |
| PATCH | `/api/admin/chats/[id]` | editor | Pauses or resumes a chat, removes a message |
| GET, POST, PATCH, DELETE | `/api/admin/administrators` | viewer / root | Lists, adds, changes or removes administrators |
| GET | `/api/admin/audit` | viewer | Audit log |
| GET, PATCH | `/api/admin/ai` | viewer / editor | AI settings and usage / change them |
| GET | `/api/admin/email-status` | viewer | Whether this deployment can send email (no secrets shown) |
| POST | `/api/admin/exports` | viewer | Records an export in the audit log |
| POST | `/api/admin/users/[id]/email` | editor | Emails one member from the team address |

## Adding a route

1. Create `route.ts` in the right group: `(shared)`, `(peer-to-peer)` or `admin`.
2. Check the signed-in user first (or `requireAdmin` for admin routes).
3. Validate the body with a zod schema from the module's `lib/schemas.ts`.
4. Put the database logic in `modules/<module>/server/`, not in the route.
5. Add the route to this page.

Before merging, check the signed-out response, a valid member response, an unauthorized member
response where relevant, malformed input, and the success response. For admin routes, test both
the minimum required level and a lower level. Do not rely on hidden UI buttons as authorization.
