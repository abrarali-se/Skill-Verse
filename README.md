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
  (auth)/                 Sign in, sign up, password reset
  (platform)/             Signed-in app: layout, _shell (sidebar, top bar, search), dashboard, account
    (peer-to-peer)/       skills, matches, explore, swaps, messages, people
    (mentoring)/          Part 2
    (ai-tutor)/           Part 2
  (admin)/admin/          Admin panel pages
  api/
    (shared)/             auth, me (profile, preferences, password, notifications, presence, overview), reports, uploadthing
    (peer-to-peer)/       explore, matches, swaps, chat, people, me/skills
    admin/                Admin API

modules/                  One folder per product module. Modules never import each other.
  peer-to-peer/           Skill Swap: components/, lib/ (types, limits, schemas), server/ (matching, swaps, swap room, conversations)
  mentoring/              Part 2: paid mentoring and collaborative projects
  ai-tutor/               Part 2: self-learning with AI
  admin/                  Admin panel: components/, lib/ (permissions, API types), server/ (admin auth, audit log, moderation)

shared/                   Features every module uses. Never imports a module.
  auth/                   Sign-in checks, rate limits, signed-in user context, auth forms
  account/                Profile, security and preference screens and schemas
  chat/                   Chat kit: message types, bubbles, composer, image viewer, inbox
  notifications/          Creating in-app notifications
  activity/               User activity log
  people/                 Person types used across modules
  uploads/                UploadThing router and photo picker
  platform/               Module descriptions shown on the landing and auth pages
  trust/                  Part 2: trust score calculation
  video-call/             Part 2: video room and whiteboard

components/               UI kit: ui/ (shadcn), app-ui/, shared/. No business logic.
lib/                      Foundation: Supabase clients (lib/supabase), fetch helpers, theme, small utilities
providers/                React providers
supabase/migrations/      Database changes, in order
```

Route groups like `(peer-to-peer)` only organise files; they don't change any URL.

## Team

Abrar Ali, Saad Ali, Muhammad Shameel
