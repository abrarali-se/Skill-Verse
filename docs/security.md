# Security

How Skill-Verse protects accounts and data, and what to keep in mind when adding code.

## Accounts and sign-in

| Protection | Where |
|---|---|
| Passwords need 8+ characters, an uppercase letter, a number and a special character | `shared/auth/schemas.ts` |
| 5 wrong passwords lock the account for 15 minutes; a completed reset lifts it | `app/api/(shared)/auth/login`, `clear-lockout` |
| A wrong sign-in never says whether the email or the password was wrong | Login route |
| Sign-in, sign-up checks and other sensitive actions are rate limited across all servers | `shared/auth/rate-limit.ts` |
| Suspended members get `403` on every API call (checked at most 30 seconds late) | `requireUser` in `shared/auth/user-auth.ts` |
| "Go back to" links after sign-in only allow pages on this site | `shared/auth/safe-next-path.ts` |
| Members can see and sign out every device on their account | Account → Security |
| The admin panel uses its own session cookie, separate from the member session | `lib/supabase/session-cookies.ts` |
| Admins can be required to use two-factor sign-in with `ADMIN_REQUIRE_MFA=true` | `modules/admin/server/admin-auth.ts` |

## Data access

- **The browser never writes to the database directly.** Writes go through API routes with the
  service role key, or `security definer` functions that do their own checks.
- **Row level security** limits what the browser can read, mostly to the member's own rows and chats.
- **Every API route checks who is calling first**: `requireUser()` for members,
  `requireAdmin(level)` for admins. The admin UI only hides buttons; the routes enforce the rules.
- **Email addresses are never readable** with the public key.
- **Blocked and suspended members** are filtered out inside the database queries for Explore and Matches.

## Files

- Storage uploads use **one-time links** for one file in one place, after the server checks type and size.
- Only URLs that point to our own storage are accepted in messages and profiles.
- See [shared/uploads/README.md](../shared/uploads/README.md).

## Video calls

- Room names are an HMAC of the swap and a server secret, so rooms can't be guessed.
- Signed passes last 3 hours and keep recording and streaming off.
- See [video-calls.md](video-calls.md).

## AI

- The guard runs on the server before and after the model, so prompt tricks can't remove the rules.
- The usage log never stores questions or answers, and admins can't read them.
- See [ai-assistant.md](ai-assistant.md).

## Admin actions

- Three access levels; only root can manage other admins, and the root admin can't be changed.
- An admin check is cached for 30 seconds per session (never when MFA is required), so removing an
  admin role or ending their session takes effect within 30 seconds.
- Every admin action, including opening a reported chat and exporting data, goes in the audit log.
- See [admin-panel.md](admin-panel.md).

## HTTP headers

Set for every page in `next.config.ts`:

| Header | Effect |
|---|---|
| `Content-Security-Policy` | Scripts, images, connections and frames only from this site, Supabase, UploadThing, Google profile photos and the Jitsi call frame. No other site can be framed or embed this one |
| `X-Frame-Options: DENY` | Stops click-jacking in older browsers |
| `X-Content-Type-Options: nosniff` | Files are only treated as their declared type |
| `Referrer-Policy: strict-origin-when-cross-origin` | Other sites only see our domain, not the full page address |
| `Permissions-Policy` | Camera, microphone and screen sharing only for this site and the call frame; location off |
| `Strict-Transport-Security` | Browsers always use HTTPS for a year |

The `X-Powered-By` header is turned off.

**Adding a new outside service?** Add its host to the right list in `contentSecurityPolicy`, or the
browser will block it.

## Secrets

- Only variables starting with `NEXT_PUBLIC_` reach the browser. Everything else stays on the server.
- Never commit `.env.local` or `.env.test.local`; `.env.example` lists the names only.
- The scheduled reminder route only runs with `Authorization: Bearer <CRON_SECRET>`.

## Checklist for a new API route

1. Start with `requireUser()` or `requireAdmin(level)`.
2. Validate the input with zod, including ids (`z.uuid()`).
3. Add a rate limit if the action sends mail, costs money (AI) or can be spammed.
4. Check the member is allowed to act on that row (their own post, a chat they're in).
5. For admin changes, write an audit log entry.
6. If it has a `GET`, add its path to `MEMBER_APIS` or `ADMIN_APIS` in
   `tests/e2e/public/api-protection.spec.ts`, so the tests check a signed-out call is refused.
