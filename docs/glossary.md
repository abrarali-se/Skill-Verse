# Glossary

Words used across Skill-Verse, in the app, the code and these docs.

## Product

| Term | Meaning |
|---|---|
| **Module** | One of the four parts of Skill-Verse: Skill Swap, Mentoring, Projects, AI Tutor. Skill Swap is built (Part 1); the others are Part 2 |
| **Member** | A signed-in user of the app. In code: `user` |
| **Admin** | A member whose `profiles.role` is `admin`, with an access level of root, editor or viewer |
| **Root admin** | The one admin whose email matches `ROOT_ADMIN_EMAIL`. Can manage other admins and can't be changed |
| **Trust Score** | 0–100 score from reviews, sessions, reliability, profile and time on the platform. See `shared/trust/README.md` |
| **Profile strength** | How complete a profile looks (name, photo, headline, bio, city). Different from the Trust Score |

## Skill Swap

| Term | Meaning |
|---|---|
| **Skill post** / **listing** | A member's post about one skill. In code and the database: `user_skills`, "listing" |
| **Offer** (`teach`) | A post saying "I can teach this", with the skills wanted back |
| **Request** (`learn`) | A post saying "I want to learn this", with the skills offered back |
| **Exchange skills** | The skills a post wants (or offers) in return |
| **Catalog** | The list of skills and categories admins manage, so names stay consistent |
| **Match** | Another member whose skills fit yours. **Full** works both ways, **partial** only one way |
| **Swap** / **swap request** | An agreement to teach each other. Starts as a request; `accepted` makes it active |
| **Track** | One swap when two people run several at once in the same chat |
| **Swap room** | The chat plus its side panel: plan, sessions, media, saved, review |
| **Goal** | Something one person will teach the other, ticked off in the plan |
| **Session** / **meeting** | A scheduled time to learn together. In the database: `swap_meetings` |
| **Pause** | A break in a swap: the chat stays open, new sessions wait |

## Chat

| Term | Meaning |
|---|---|
| **Receipts** | One tick sent, two ticks delivered, two coloured ticks read |
| **Pinned message** | Up to 3 per chat, visible to both people |
| **Starred message** | Saved privately by one person |
| **Paused chat** / **locked** | An admin stopped messages in a chat. In the database: `locked_at` |
| **`@ai`** | A message starting with `@ai` is a question for the AI assistant |
| **Private / shared answer** | An AI answer only you see, or one posted into the chat |
| **Study notes** | Notes the AI writes from the whole chat |

## Technical

| Term | Meaning |
|---|---|
| **Service role** | The Supabase key that can skip row level security. Server only |
| **Publishable key** | The public Supabase key the browser uses. Can only do what RLS allows |
| **RLS** | Row level security: database rules about which rows each member can read |
| **Route group** | A folder in brackets, like `(platform)`, that organises files without changing URLs |
| **Proxy** | `proxy.ts`, which runs before every request to refresh the session (Next.js 16's name for middleware) |
| **Channel** | A Supabase Realtime connection. See [realtime.md](realtime.md) |
| **JaaS** | Jitsi as a Service by 8x8, which runs the video calls |
| **Audit log** | The record of every admin action (`admin_logs`) |
| **Activity log** | The record of important member account events (`user_activity_logs`) |
