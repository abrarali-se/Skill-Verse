# Skill-Verse documentation

Start with **Setup** if you're running the project for the first time.

| Doc | Read it to |
|---|---|
| [Setup](setup.md) | Install, configure environment variables and run the app |
| [Architecture](architecture.md) | Understand the layers, request flow and Supabase clients |
| [Database](database.md) | See the tables and the security rules |
| [API reference](api.md) | Find every API route, its methods and who can call it |
| [Skill swaps and chat](skill-swaps.md) | Follow a swap from posting a skill to a finished session |
| [AI assistant](ai-assistant.md) | Learn how `@ai`, the AI panel, notes, limits and the guard work |
| [Email](email.md) | See which mails are sent, from where, and how reminders run |
| [Video calls](video-calls.md) | Understand calls, private rooms and signed passes |
| [Admin panel](admin-panel.md) | Learn access levels, moderation actions, exports and the audit log |
| [Security](security.md) | See how accounts, data and files are protected, and the checklist for new routes |

## Folder guides

Each main folder has a README explaining its files:

| Folder | Covers |
|---|---|
| [modules/peer-to-peer](../modules/peer-to-peer/README.md) | Skill Swap screens, rules and server logic |
| [modules/admin](../modules/admin/README.md) | Admin screens, permissions, audit log, adding an admin page |
| [shared/auth](../shared/auth/README.md) | `requireUser`, rate limits, sign-in forms, password rules |
| [shared/account](../shared/account/README.md) | Profile, preferences, security, portfolio, welcome steps |
| [shared/chat](../shared/chat/README.md) | Chat parts, limits and how sending works |
| [shared/ai](../shared/ai/README.md) | AI client, guard and the rules for changing them |
| [shared/email](../shared/email/README.md) | Sending mail and adding a new one |
| [shared/uploads](../shared/uploads/README.md) | UploadThing and Storage uploads |
| [shared/video-call](../shared/video-call/README.md) | Video call files |
| [shared/trust](../shared/trust/README.md) | Trust Score calculation |
| [lib](../lib/README.md) | Supabase clients, data fetching, theme, helpers |
| [components](../components/README.md) | The UI kit |

Elsewhere in the repo:

- [README](../README.md): what Skill-Verse is and the folder structure
- [FEATURES](../FEATURES.md): the full feature list
- [CONTRIBUTING](../CONTRIBUTING.md): how the team works with git
- [tests/README](../tests/README.md): running unit and browser tests
- [shared/trust/README](../shared/trust/README.md): how the Trust Score is calculated
- [shared/video-call/README](../shared/video-call/README.md): video call files, one by one
