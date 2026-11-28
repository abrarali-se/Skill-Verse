# Video calls

Calls use **Jitsi as a Service** (8x8 JaaS). Jitsi draws the video; Skill-Verse adds its own
controls, lobby, whiteboard and feedback around it. The code lives in `shared/video-call/`
so Part 2 (mentoring live classes, project group calls) can reuse it.
A file-by-file list is in [shared/video-call/README.md](../shared/video-call/README.md).

## Starting a call

There are two ways into a call, both served at `/call/[id]`:

| Call id | Started from |
|---|---|
| A session id from `swap_meetings` | A scheduled swap session |
| `chat-<conversation id>` | The call button in a swap chat |

Both people of a swap always land in the **same private room**.

## The call, step by step

1. **Load** `call-experience.tsx` fetches `GET /api/calls/[id]`. The server checks you belong
   to the swap and returns the room name and, when configured, a signed pass (JWT).
2. **Lobby** `call-lobby.tsx` shows a camera preview and mic test. The camera is released
   before Jitsi starts so the two don't fight over it.
3. **Ring** once you're in, `POST /api/calls/[id]/ring` sends your partner a notification
   with a Join button and posts a line in the swap chat.
4. **Call** `call-room.tsx` with chat, goals, notes, people, reactions, whiteboard and
   keyboard shortcuts.
5. **Feedback** `call-feedback.tsx` lets you mark the session complete and review your partner.

## Private rooms

`jaas.ts` builds room names with an HMAC of the swap key and a server secret:

```
skillverse<first 24 hex chars of HMAC-SHA256(secret, key)>
```

So nobody can guess the room of someone else's swap from its id.

## Signed passes

When `JAAS_KEY_ID` and `JAAS_PRIVATE_KEY` are set, the server signs an RS256 JWT for each
person, valid for **3 hours**, with their name and avatar. Premium features (recording,
live streaming, transcription) stay off in the token.

Without those two variables, calls still join, just without a pass.

## One device per person

`use-call-presence.ts` tracks who is in the call on which device using Supabase Realtime
presence. If you open the call on a second device, you get **"Join here instead"**, which
moves the call to that device.

## Shared whiteboard

`use-shared-board.ts` sends strokes to the other person live over a Supabase Realtime
broadcast channel. The board lasts for the call; nothing is saved to the database.

## Return to call

`active-call.ts` remembers the open call in the browser tab. If you leave the call page to
check something in the app, a **Return to call** bar shows at the top.

## Environment variables

```env
JAAS_APP_ID=vpaas-magic-cookie-xxxxxxxx
JAAS_KEY_ID=vpaas-magic-cookie-xxxxxxxx/abc123
JAAS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
```

The private key can be pasted on one line with `\n` between lines. If `JAAS_KEY_ID` is only
the short key part, the app id is added in front automatically.

## Not done yet

- Recording (planned for paid mentoring in Part 2)
