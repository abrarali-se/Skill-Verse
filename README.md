# Skill-Verse

A unified learning ecosystem where people swap skills for free, learn from paid mentors, collaborate on real-world instructor-led projects, and practice with an AI tutor — all under one trusted profile.

## The Idea

Most learning platforms treat free peer-learning, paid instruction, and self-practice as separate, disconnected activities. Skill-Verse brings them together under one shared identity — so the credibility a learner or instructor builds in one place carries forward everywhere else on the platform.

## Modules

- **Skill Swapping** — Free, peer-to-peer exchange of skills between users.
- **Paid Mentoring & Collaborative Projects** — Learn from instructors through courses and live classes, or collaborate directly on real, instructor-led projects for hands-on experience.
- **Self-Learning with AI** — An AI tutor for open-ended learning, practice, quizzes, and personalized guidance.

## Status

This is a Final Year Project. Part 1 (the shared foundation, Skill Swapping and the admin panel) is built. Part 2 adds Paid Mentoring, Collaborative Projects and the AI tutor.

## Folder structure

The code is split into layers. Each layer may only import from the layers below it, and ESLint enforces this.

```
app/                      Routes only: pages, layouts and API route files. Keep them thin.
  (landing)/ (legal)/     Public pages
  (features)/             Feature pages for each module (/features/[module])
  (public)/               Public portfolio (/u/[username])
  (auth)/                 Sign in, sign up, password reset
  (onboarding)/           Welcome steps after sign-up
  (platform)/             Signed-in app: layout, _shell (sidebar, top bar, search), dashboard, account
    (peer-to-peer)/       skills, matches, explore, swaps, sessions, messages, people
    (mentoring)/          Part 2
    (ai-tutor)/           Part 2
  (call)/                 Video call page (/call/[id])
  (admin)/admin/          Admin panel pages
  api/
    (shared)/             auth, me (profile, preferences, password, notifications, presence, overview, blocks), reports, uploadthing
    (peer-to-peer)/       explore, matches, swaps, sessions, chat (and chat AI), calls, people, me/skills
    admin/                Admin API
    cron/                 Scheduled jobs (session reminder emails)

modules/                  One folder per product module. Modules never import each other.
  peer-to-peer/           Skill Swap: components/, lib/ (types, limits, schemas), server/ (matching, swaps, swap room, conversations)
  mentoring/              Part 2: paid mentoring and collaborative projects
  ai-tutor/               Part 2: self-learning with AI
  admin/                  Admin panel: components/, lib/ (permissions, API types), server/ (admin auth, audit log, moderation)

shared/                   Features every module uses. Never imports a module.
  auth/                   Sign-in checks, rate limits, signed-in user context, auth forms
  account/                Profile, security and preference screens and schemas
  chat/                   Chat kit: message types, bubbles, composer, image viewer, inbox
  ai/                     AI client with provider fallback, guard, limits and settings
  email/                  Sending email through Resend, mail layout, member and account mails
  notifications/          Creating in-app notifications
  activity/               User activity log
  people/                 Person types used across modules
  uploads/                UploadThing router and photo picker
  platform/               Module descriptions shown on the landing and auth pages
  trust/                  Trust score calculation
  video-call/             Video room, lobby and whiteboard (Jitsi as a Service)
  support/ ui/            Help requests, shared page parts

components/               UI kit: ui/ (shadcn), app-ui/, shared/. No business logic.
lib/                      Foundation: Supabase clients (lib/supabase), fetch helpers and data store (lib/api), theme, small utilities
providers/                React providers
tests/                    unit/ (Vitest) and e2e/ (Playwright)
docs/                     Developer documentation
```

Database scripts are kept outside the repository; see [docs/database.md](docs/database.md).

Route groups like `(peer-to-peer)` only organise files; they don't change any URL.

## Documentation

This repository contains the following Markdown documentation and README files.

### Documentation hub

- [Documentation index](docs/README.md): entry point for all product and developer docs
- [Setup](docs/setup.md): installation, environment variables and scripts
- [User guide](docs/user-guide.md): using Skill Swap as a member
- [Glossary](docs/glossary.md): terms used in the app, code and documentation
- [Architecture](docs/architecture.md): layers, request flow and Supabase clients
- [Database](docs/database.md): tables and security rules
- [API reference](docs/api.md): API routes, methods and access requirements
- [Skill swaps and chat](docs/skill-swaps.md): the complete swap lifecycle
- [Realtime](docs/realtime.md): live channels, messages and online status
- [AI assistant](docs/ai-assistant.md): AI panel, notes, limits and guard
- [Email](docs/email.md): sent mail and scheduled reminders
- [Video calls](docs/video-calls.md): rooms and signed passes
- [Admin panel](docs/admin-panel.md): access levels, moderation and audit logs
- [Security](docs/security.md): account, data and file protection

### Folder READMEs

- [App](app/README.md): routes, page map, app shell and adding pages
- [Components](components/README.md): UI kit, shared building blocks and styling
- [Library](lib/README.md): Supabase clients, data fetching, theme and helpers
- [Admin module](modules/admin/README.md): admin screens, permissions and server logic
- [AI Tutor module](modules/ai-tutor/README.md): AI Tutor module structure
- [Mentoring module](modules/mentoring/README.md): mentoring and collaborative projects structure
- [Peer-to-peer module](modules/peer-to-peer/README.md): Skill Swap screens, rules and server logic
- [Swap room](modules/peer-to-peer/components/swap-room/README.md): chat, sessions, media and AI panel
- [Account](shared/account/README.md): profile, preferences, security and onboarding
- [Activity](shared/activity/README.md): member activity log
- [AI](shared/ai/README.md): AI client, guard and limits
- [Authentication](shared/auth/README.md): signed-in context, rate limits and auth forms
- [Chat](shared/chat/README.md): chat components, limits and sending
- [Email](shared/email/README.md): sending email and adding new messages
- [Notifications](shared/notifications/README.md): in-app notifications and types
- [Platform](shared/platform/README.md): module descriptions and shared platform behavior
- [Support](shared/support/README.md): member help requests
- [Trust](shared/trust/README.md): Trust Score calculation
- [UI](shared/ui/README.md): shared page parts and phone bottom sheet
- [Uploads](shared/uploads/README.md): UploadThing and Storage uploads
- [Video call](shared/video-call/README.md): video call files
- [Tests](tests/README.md): unit and browser tests

### Project guides

- [Features](FEATURES.md): complete feature list
- [Contributing](CONTRIBUTING.md): Git workflow and team rules
- [Repository instructions](AGENTS.md): agent and project-specific instructions

## Team

Abrar Ali, Saad Ali, Muhammad Shameel