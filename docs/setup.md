# Local setup

How to run Skill-Verse on your own machine.

## Requirements

- Node.js 20 or newer
- [pnpm](https://pnpm.io) (the repo has a `pnpm-lock.yaml`)
- A Supabase project with the Skill-Verse schema (see [database.md](database.md))
- An UploadThing app, for profile photo uploads
- Optional: Resend (email), a Gemini or OpenRouter key (AI), a JaaS account (signed video call passes)

## 1. Install

```bash
git clone https://github.com/abrarali-se/Skill-Verse.git
cd Skill-Verse
pnpm install
```

## 2. Environment variables

Copy the example file and fill in your own values:

```bash
cp .env.example .env.local
```

### Required

| Variable | Used by | Where to find it |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser and server | Supabase → Project Settings → API keys |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Supabase → Project Settings → API keys (secret) |
| `UPLOADTHING_TOKEN` | Server only | UploadThing dashboard → API Keys |

### Optional features

| Feature | Variables | Without them |
|---|---|---|
| Admin panel | `ROOT_ADMIN_EMAIL`, `ADMIN_REQUIRE_MFA` | No one has root admin access |
| Email | `RESEND_API_KEY`, `NEXT_PUBLIC_SITE_URL`, `EMAIL_*` | Mails are skipped and logged |
| Session reminders | `CRON_SECRET` | The reminder job refuses every call |
| AI assistant | `GEMINI_API_KEY` and/or `OPENROUTER_API_KEY` (or `AI_API_KEY` + `AI_BASE_URL`) | AI shows as unavailable |
| Signed video calls | `JAAS_APP_ID`, `JAAS_KEY_ID`, `JAAS_PRIVATE_KEY` | Calls join without a signed pass |

Details: [email.md](email.md), [ai-assistant.md](ai-assistant.md), [video-calls.md](video-calls.md),
[admin-panel.md](admin-panel.md).

Never commit `.env.local`. Every variable without `NEXT_PUBLIC_` must stay on the server.

## 3. Supabase Auth settings

In Supabase → Authentication → URL Configuration:

- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** `http://localhost:3000/callback` and `http://localhost:3000/confirm`

Turn on Google under Authentication → Providers if you want Google sign-in.

## 4. Run

```bash
pnpm dev
```

Open <http://localhost:3000>.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Development server with hot reload |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint, including the folder boundary rules |
| `pnpm typecheck` | TypeScript check without building |
| `pnpm test` | Unit tests (Vitest, about 5 seconds) |
| `pnpm test:e2e` | Browser tests (Playwright); needs `pnpm build` first |
| `pnpm test:all` | Unit tests, build and browser tests |

Browser tests need test accounts in `.env.test.local`. See [tests/README.md](../tests/README.md).

Before opening a pull request, run `pnpm lint`, `pnpm typecheck` and `pnpm test`.
The team's git workflow is in [CONTRIBUTING.md](../CONTRIBUTING.md).

## Resetting local development

When local data or dependencies become stale, use the smallest reset that fixes the problem:

1. Stop the dev server and start `pnpm dev` again after changing `.env.local`.
2. Remove `.next/` and run `pnpm dev` again if a page keeps showing an old build.
3. Run `pnpm install` if the lockfile or `package.json` changed.
4. Sign out and back in after changing the Supabase project or switching between test accounts.

Do not delete the lockfile or commit `.env.local` as a way to repair a local setup. Database
changes must be applied through the team's SQL scripts; see [database.md](database.md).

## Common problems

- **"Invalid API key" on sign in:** check the Supabase URL and publishable key in `.env.local`, then restart `pnpm dev`.
- **Email links open the wrong site:** the Site URL in Supabase, or `NEXT_PUBLIC_SITE_URL`, still points to production.
- **Photo upload fails:** `UPLOADTHING_TOKEN` is missing or belongs to another app.
- **No emails arrive:** `RESEND_API_KEY` is missing, or the sending domain isn't verified in Resend.
  Admins can check with the email status page.
- **AI says it's unavailable:** no AI key is set, or an admin turned it off on `/admin/ai`.
- **Admin panel says you have no access:** the account's `role` in the `profiles` table must be `admin`.
  To get full (root) access, its email must also match `ROOT_ADMIN_EMAIL`.
- **Port 3000 is already in use:** stop the other Next.js process, or run `pnpm dev -- -p 3001`
  and update the Supabase local redirect URLs for that port.
- **The app shows an empty list:** confirm the browser is using the expected Supabase project and
  check the browser Network panel for a `401`, `403` or `500` response.
