# Database

Skill-Verse uses Supabase Postgres, with Supabase Auth, Realtime and Storage.

The SQL migrations are **not kept in this repository** (`/supabase/` is in `.gitignore`).
Ask the team lead for access to the database scripts when you set up a new Supabase project.

## Main tables

### Accounts

| Table | Holds |
|---|---|
| `profiles` | Name, username, photo, headline, bio, city, role (`user` or `admin`), account status |
| `user_preferences` | Visibility, email notifications, time zone and other settings |
| `user_auth_management` | Sign-in method and email lookup, read only by the server |
| `auth_login_attempts` | Failed sign-ins, for the 5 attempts / 15 minute lockout |
| `auth_rate_limits` | Rate limit counters shared by every server instance |
| `support_requests` | Help requests sent to the Skill-Verse team |
| `trust_score_history` | Every Trust Score change, with its source and reason |

### Skill swaps

| Table | Holds |
|---|---|
| `skills` | The skill catalog that admins manage |
| `user_skills` | Skill posts: offer or request, level, availability, format, visibility, moderation status |
| `swap_requests` | Swap requests, their status, pauses and cancellations |
| `swap_goals` | What each person will teach in an accepted swap |
| `swap_meetings` | Scheduled sessions, with reminder timestamps |
| `swap_reviews` | Reviews after a session |

### Chat

| Table | Holds |
|---|---|
| `chat_conversations` | One chat per pair of people; `locked_at` is set when an admin pauses it |
| `chat_messages` | Messages, with replies, edits, receipts and an AI flag |
| `chat_message_hides` | "Delete for me" |
| `chat_message_reactions` | Emoji reactions |
| `chat_message_stars` | Starred (saved) messages, private to each member |

### AI

| Table | Holds |
|---|---|
| `ai_settings` | One row: assistant and notes on or off, daily limits |
| `ai_requests` | Usage log for daily limits. Never the question or answer |
| `chat_ai_notes` | Study notes made from a chat, private or shared |

### Moderation and notifications

| Table | Holds |
|---|---|
| `notifications` | In-app notifications |
| `reports` | Member reports, status `pending`, `reviewing`, `resolved` or `dismissed` |
| `admin_logs` | The admin audit log |

## Security rules

- **Row level security is on** for the app's tables; new tables must turn it on too.
- **The browser only reads**, and only rows it's allowed to see (mostly for Realtime).
- **All writes** go through API routes with the service role key, or through `security definer`
  functions like `send_chat_message` that do their own checks (member of the chat, chat not paused).
- **Emails are never readable** with the public key.
- **Files** (chat photos, banners) go to Supabase Storage through one-time upload links from the
  server, so the browser can't write anywhere else.

## Usernames

- 3 to 30 characters: lowercase letters, numbers and underscores
- Made from the email at sign-up: `ali.khan+work@gmail.com` becomes `ali_khan`
- If it's taken, a number is added: `ali_khan_2`
- Members can change it once a week

## Changing the schema

1. Write the change as a SQL script that's safe to run twice: `create table if not exists`,
   `add column if not exists`, `create or replace function`, `drop policy if exists` before `create policy`.
2. Start it with a comment that says what it does and why.
3. Turn on row level security for new tables and add only the read policies the browser needs.
4. Share the script with the team, run it on the shared database, and add the table to this page.

### Migration checklist

Before applying a schema change to the shared database:

- Confirm the change is backward compatible with the currently deployed application.
- Check existing rows and nullability before adding a required column or constraint.
- Add indexes for columns used by frequent filters, joins or ordered pagination.
- Review every policy with both a member session and a signed-out request.
- Test service-role writes and browser reads separately; service-role access bypasses RLS.
- Keep a rollback or repair script when the change modifies existing data.
- Record the table, function or policy change in this document after the script succeeds.

Never test destructive SQL against the shared database first. Use a disposable Supabase project
or a transaction where the operation supports one, then verify the affected rows and policies.
