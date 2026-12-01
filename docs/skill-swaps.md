# Skill swaps and chat

The Skill Swapping module (`modules/peer-to-peer`) lets members teach each other for free.
This page walks through the flow from posting a skill to finishing a session.

## 1. Posting skills

A member creates posts under **My Skills** (`/skills`). Each post has a type:

- **Offer** (`teach`): a skill I can teach, plus the skills I'd like back in return.
- **Request** (`learn`): a skill I want to learn, plus the skills I can offer in return.

Each post also has a level, availability (free times), session format, language, visibility
and a description. Limits live in `modules/peer-to-peer/lib/skills.ts`:

| Limit | Value |
|---|---|
| Posts per member | 30 |
| Skills in one exchange | 8 |
| Description length | 600 characters |

Deleting a post archives it, so it can be restored from `/api/me/skills/[id]/restore`.
An admin can also take a post down; the owner then can't bring it back.

Skill names come from a shared catalog that admins manage, so "React" and "react.js" don't
end up as two different skills.

## 2. Finding people

- **Explore** (`/explore`) lists every live post, newest first. It pages with a cursor
  (the last item's time and id), so later pages load as fast as the first one.
- **Matches** (`/matches`) ranks people whose skills fit yours.

People who are suspended, private, or blocked (either way) never appear in either list.

### Match score

`modules/peer-to-peer/server/matching.ts` scores each match from 0 to 100:

| Part | Weight | Measures |
|---|---|---|
| Skills | 50% | How much of what you want they teach, and of what they want you teach |
| Level | 15% | Of the skills they'd teach you, how many they know better than you |
| Times | 15% | How many matching skills share a free time |
| Language | 10% | Whether you share a session language |
| Trust | 10% | Their Trust Score |

A **full** match works both ways; a **partial** match only one way, and can earn at most half
of the Skills part, so it always ranks below a full match.

## 3. Swap requests

From a match or a post, a member sends a swap request (`POST /api/swaps`) with what they'll
teach, what they want to learn, and a short intro message.

| Status | Meaning |
|---|---|
| `pending` | Waiting for the other person |
| `accepted` | Swap is active, a swap room and chat open |
| `rejected` | Declined |
| `ignored` | Hidden by the receiver; the sender still sees it as pending |
| `cancelled` | Withdrawn by the sender, or ended later with a reason |

A member can have up to **10 open sent requests** at once, and the intro message is up to 500 characters.

Requests are answered with `PATCH /api/swaps/[id]`. The **Swaps** page (`/swaps`) has four
tabs: received, sent, active and history (declined, ignored and cancelled swaps).

### After a swap is accepted

| Action | What happens |
|---|---|
| Pause | Take a break: the chat stays open, new sessions wait. The partner can ask to resume |
| Resume | Ends the pause |
| Cancel | Ends the swap with a reason; it moves to history |
| Undo cancel | Brings a just-cancelled swap back |
| Restart | Asks the partner to start a cancelled swap again; they accept or decline |

The screen updates straight away (`applySwapAction` in `lib/swaps.ts`) and corrects itself if
the server refuses.

### Several swaps between the same two people

Two people can run several swaps at once, for example Python ⇄ Android and Design ⇄ SQL.
Each swap keeps its own goals, sessions and review, and they all share **one chat**
(`modules/peer-to-peer/server/swap-tracks.ts`). The chat stays open while any of their swaps is
active, and becomes read only when none is left. Changes such as "Abrar paused Python ⇄ Android"
are posted in the chat.

### Edge cases

- A request can become unavailable between opening a card and submitting it. Refresh the data
  and show the server's current state instead of creating a duplicate request.
- A member cannot request a post from someone who is blocked, suspended, private or no longer
  offering that post.
- Accepting a request is idempotent from the member's point of view: retrying after a network
  timeout must not create a second swap room or chat.
- Cancelling or pausing a swap does not erase its history. The reason and related sessions remain
  available to the member and to authorized admins.
- When several swaps share one chat, close the chat only after every related swap is inactive.

## 4. The swap room

Every accepted swap gets a room (`/messages`), with the chat on one side and the plan on the other.

- **Goals** (`swap_goals`): what each person will teach the other, ticked off as they go.
- **Sessions** (`swap_meetings`): one person proposes a time and length
  (30, 45, 60, 90 or 120 minutes), the other confirms or declines.
  Statuses: `proposed`, `confirmed`, `declined`, `cancelled`, `completed`.
- **Reviews** (`swap_reviews`): after a session, each person rates the other. Reviews feed
  the Trust Score.
- **Media**: photos, links and code snippets shared in the chat, collected in one tab.

All sessions across swaps are listed on `/sessions`.

## 5. Chat

The chat kit lives in `shared/chat` so mentoring can reuse it in Part 2.

- Sent, delivered and read receipts
- Reply, edit, delete for me / for everyone
- Reactions, up to three pinned messages per chat, and starred (saved) messages
- Up to five chats pinned to the top of the inbox
- Photo messages, stored in Supabase Storage through one-time upload links
- Live updates through Supabase Realtime

Messages are sent through the `send_chat_message` database function, which checks the
member is part of the chat and that the chat isn't paused by an admin.

## 6. Safety

- **Block** a person (`POST /api/people/[id]/block`): they disappear from your lists and can't message you.
- **Report** a person (`POST /api/reports`), optionally pointing at a chat or a single message.
  Reasons: harassment, spam, no-show, inappropriate, fraud, other. Reports go to the admin
  panel's Reports queue with status `pending`, `reviewing`, `resolved` or `dismissed`.
- Admins can pause a chat, remove a message, warn a member or suspend an account.
  See [admin-panel.md](admin-panel.md).

## 7. Video calls

Both people of a swap can start a call from the chat or join a scheduled session.
See [video-calls.md](video-calls.md).

## 8. AI and email

- Members can ask an AI about the skills they're swapping, or turn the chat into study notes.
  See [ai-assistant.md](ai-assistant.md).
- Swap requests, accepted swaps, session changes and reminders also go out by email.
  See [email.md](email.md).
