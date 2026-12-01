# Architecture

Skill-Verse is a single Next.js 16 app (App Router) on top of Supabase.
The short folder map is in the [README](../README.md#folder-structure); this page explains how the parts work together.

## Stack

| Part | Used for |
|---|---|
| Next.js 16 + React 19 | Pages, layouts and API routes |
| Supabase | Postgres database, Auth, Realtime and Storage |
| Tailwind CSS 4 + shadcn/ui + Base UI | Styling and UI components |
| react-hook-form + zod | Forms and validation, shared by the UI and API |
| UploadThing | Profile photo uploads |
| Jitsi as a Service (8x8 JaaS) | Video calls |
| Resend | Email |
| Gemini / OpenRouter (OpenAI-compatible) | AI assistant in chats |
| GSAP, Motion, Lenis | Landing page animations and smooth scrolling |
| Vitest, Playwright | Unit and browser tests |

## Layers

```
app/          routes (thin)
   ↓
modules/      one folder per product module (peer-to-peer, admin, mentoring, ai-tutor)
   ↓
shared/       features every module uses (auth, chat, AI, email, video calls, uploads, trust score)
   ↓
lib/, components/, providers/   foundation: Supabase clients, fetch helpers, UI kit, theme
```

Each layer only imports from the layers below it. `eslint.config.mjs` enforces this with
`no-restricted-imports`, so `pnpm lint` fails if, for example, `shared/` imports a module or
one module imports another. Only `modules/admin` may use other modules, because it moderates them.

Inside a module the same three folders repeat:

- `components/` screens and pieces used only by this module
- `lib/` types, limits and zod schemas used by both the UI and the API routes
- `server/` database and business logic, called only from API routes

## What lives in `shared/`

| Folder | What it does |
|---|---|
| `auth/` | Sign-in checks, rate limits, signed-in user context, auth forms |
| `account/` | Profile, security, preferences, portfolio and devices screens |
| `chat/` | Message types, bubbles, composer, image viewer, inbox, chat preferences |
| `ai/` | AI client with provider fallback, the guard, limits and settings |
| `email/` | Sending through Resend, the mail layout, member and account mails |
| `video-call/` | Lobby, call room, whiteboard, presence, JaaS passes |
| `notifications/` | Creating in-app notifications |
| `trust/` | Trust Score calculation |
| `uploads/` | UploadThing router, Storage upload links, photo picker |
| `activity/`, `people/`, `support/`, `platform/`, `ui/` | Activity log, person types, help requests, module descriptions, shared page parts |

## How a request flows

1. **`proxy.ts`** runs on every request (except static files). It refreshes the Supabase
   session cookie through `lib/supabase/proxy-session.ts`.
2. **A page** in `app/` renders a view from `modules/` or `shared/`.
3. **The view** loads data with the helpers in `lib/api/` (`api-fetch.ts`, `use-api-data.ts`
   and `data-store.ts`). The data store shares one copy of each API result between screens,
   merges duplicate requests, and keeps member data in the tab's sessionStorage so a reload
   shows the last data at once while fresh data loads.
4. **The API route** in `app/api/` checks who is signed in, validates the body with zod,
   checks rate limits, then calls a function in `modules/*/server` or `shared/*`.
5. **The server function** reads and writes Supabase with the service role client
   (`lib/supabase/admin.ts`), and may send a notification or an email.

## Who can write to the database

The browser **never writes directly** to the database.

- Writes happen on the server with the service role key, or through `security definer`
  database functions such as `send_chat_message`.
- The browser only **reads**, and only what row level security allows, mostly for Realtime updates.

This stops anyone from skipping the API's checks by calling Supabase directly with the public key.

## Supabase clients

| File | Runs in | Key | Use it for |
|---|---|---|---|
| `lib/supabase/client.ts` | Browser | Publishable | Realtime subscriptions, reading your own data |
| `lib/supabase/server.ts` | Server | Publishable + user cookie | Finding out who is signed in |
| `lib/supabase/admin.ts` | Server | Service role | All writes, and reads that need to skip RLS |

## Realtime

Supabase Realtime keeps these features live without polling:

- New chat messages, read receipts and reactions
- Notifications (the bell in the top bar)
- Online status
- Who is in a video call, and the shared whiteboard (presence and broadcast channels)

## Scheduled work

`/api/cron/session-reminders` is called every 5 minutes by a scheduler with `CRON_SECRET`.
It sends session reply reminders and "starting soon" emails. See [email.md](email.md).

## Route groups

Folders in brackets, like `app/(platform)/(peer-to-peer)/`, only organise files. They don't
appear in the URL, so `app/(platform)/(peer-to-peer)/swaps/page.tsx` is served at `/swaps`
and `app/api/(peer-to-peer)/swaps/route.ts` at `/api/swaps`.

## Adding a feature safely

Use this order when adding a feature:

1. Define shared types, limits and zod schemas in the owning module's `lib/` folder.
2. Put database reads, writes and authorization-sensitive decisions in `server/`.
3. Add a thin API route that authenticates, validates input and calls the server function.
4. Render the feature from a module component through a thin page in `app/`.
5. Add the route to [api.md](api.md), update the relevant folder README, and add focused tests.

Keep imports pointed downward. A route may call a module or shared server function, but a module
must not import another product module. If two modules need the same behavior, move the smallest
shared part into `shared/` instead of creating a cross-module import.

Before opening a pull request, run `pnpm lint`, `pnpm typecheck` and the tests for the changed
area. The lint check is the quickest way to catch a layer-boundary violation.

## Related docs

- [Setup](setup.md)
- [Database](database.md)
- [API reference](api.md)
- [Skill swaps and chat](skill-swaps.md)
- [AI assistant](ai-assistant.md)
- [Email](email.md)
- [Video calls](video-calls.md)
- [Admin panel](admin-panel.md)
