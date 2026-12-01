# Realtime

Skill-Verse uses Supabase Realtime so chats, notifications, swap rooms and calls update without
reloading. There are two kinds of channel:

- **Database changes** (`postgres_changes`): the browser is told when a row it's allowed to read is
  added or changed. Row level security decides what each member can hear about.
- **Broadcast / presence**: messages sent straight between browsers, never saved. Used where speed
  matters more than storage (typing, the whiteboard, who's in a call).

## Channels

| Channel | Opened in | Listens for |
|---|---|---|
| `notifications:<user id>` | `app/(platform)/_shell/live-updates.tsx` | New rows in `notifications` for this member (the bell) |
| `inbox:<user id>` | `shared/chat/chat-inbox.tsx` | New messages and new or changed chats, for the inbox list and unread badge. One connection for the whole app |
| `chat:<chat id>` | `modules/peer-to-peer/components/swap-room/thread/use-chat-live.ts` | The open chat: broadcast `message`, `read`, `reaction`, `ai`, `typing`; database inserts and updates on `chat_messages`; updates to the chat itself (paused, ended) |
| `room:<swap id>` | `modules/peer-to-peer/components/swap-room/use-swap-room.ts` | Any change to `swap_goals` or `swap_meetings` of that swap |
| `call:<room>` | `shared/video-call/use-call-presence.ts` | Presence: who is in the call, on which device |
| `board:<room>` | `shared/video-call/use-shared-board.ts` | Broadcast: whiteboard strokes |

## Why messages use both broadcast and the database

When you send a message, it's **broadcast** to the other person's screen at once, then saved. The
database insert arrives through `postgres_changes` a moment later. Both carry the same message id,
so the message shows once. Messages feel instant, and nothing is lost if a broadcast is missed.

## Online status

Online status isn't a Realtime channel. While a tab is visible, the app shell calls
`POST /api/me/presence` every 60 seconds, which saves `last_seen_at`. A member counts as online if
they were seen in the last 5 minutes (`ONLINE_WINDOW_MS`), and only if they allow it in Preferences.

## Rules for new live features

- Always remove the channel when the component unmounts (`supabase.removeChannel(channel)`).
- Use the browser client from `lib/supabase/client.ts`; it can only read.
- Filter database channels (`filter: "user_id=eq.<id>"`) so the browser isn't sent rows it doesn't need.
- For a new table, add it to the Supabase Realtime publication and give it a read policy, or no
  changes will arrive.
- Don't trust broadcast data for anything that matters: the server must still check and save it.

## Troubleshooting live updates

When a screen is stale, check the problem in this order:

1. Confirm the browser session is still valid. A signed-out tab cannot receive member updates.
2. Check the browser console for a channel subscription error or a failed API request.
3. Reload the page. If the new state appears after reload, the write succeeded and the live
  subscription is the likely problem.
4. Check that the row is covered by a readable RLS policy and that the table is in the Realtime
  publication.
5. Check that the component removes and recreates its channel when the user, chat or swap id
  changes.

Broadcast events are delivery hints, not the source of truth. A missed event must be repaired by
the next database read or refresh; never mark a message, goal or session complete from an
unverified broadcast alone.
