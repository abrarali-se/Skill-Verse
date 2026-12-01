# AI assistant in swap chats

Members can ask an AI for help inside a swap chat. The shared code is in `shared/ai/`,
the swap-specific parts in `modules/peer-to-peer/server/ai-chat.ts` and the chat UI in
`modules/peer-to-peer/components/swap-room/` (`ai-panel.tsx`, `use-chat-ai.ts`).

## Two ways to ask

| | `@ai` in the chat (inline) | AI panel |
|---|---|---|
| How | Start a message with `@ai` | Open the AI panel beside the chat |
| Answers | Short answers about the skills being swapped | Works on what's in the chat: plans, summaries, what to do next |
| Question length | Up to 500 characters | Up to 500 characters |

## Private or shared

An `@ai` question can be **private** (only the person who asked sees the answer) or **shared**
(the answer is posted into the chat from them, marked as AI). A private answer can be shared
later. Panel answers are always private until shared.

In their chat preferences, members choose what happens when they send `@ai`: ask each time,
always private, or always shared. Shared answers need the chat to be open (not paused or read only).

## Study notes

One click turns the whole chat into study notes (`POST /api/chat/[id]/ai/notes`).
Notes can be private or shared with the partner, and can be deleted later.

## Daily limits

Limits are per member, per day (UTC). Only successful requests count; a question the guard
refuses costs nothing.

| Setting | Default |
|---|---|
| Assistant on | yes |
| Notes on | yes |
| Questions per day | 30 |
| Notes per day | 5 |

Admins change these on **/admin/ai** (editor or above). Changes apply within 30 seconds,
because the settings are cached that long.

## The guard

The model is told its rules, but a prompt alone can be talked around. So `shared/ai/ai-guard.ts`
also checks on our server:

- **Before the AI is called** (`screenQuestion`): refuses questions that try to change, remove or
  reveal the rules, or ask for long jobs (whole apps, pages, essays, assignments).
- **Off-topic questions:** the model answers with an `OFF_TOPIC` token, which the server turns
  into a polite refusal that names the skills being swapped.
- **After the answer comes back** (`checkAnswer`): trims overly long answers and code before anyone sees them.

## Providers and fallback

`shared/ai/ai-client.ts` talks to any OpenAI-compatible API. Every provider you configure is
tried in this order, and each provider's models in the order listed:

| Order | Provider | Key | Model list override |
|---|---|---|---|
| 1 | Google Gemini | `GEMINI_API_KEY` | `GEMINI_MODELS` |
| 2 | OpenRouter | `OPENROUTER_API_KEY` | `OPENROUTER_MODELS` |
| 3 | Any OpenAI-compatible API | `AI_API_KEY` + `AI_BASE_URL` | `AI_MODEL` |

The defaults are free-tier models. With no key set, the AI features show as unavailable.

## Privacy

- Questions and answers are stored for the member who asked, so their history stays in the panel.
  Notes are stored in `chat_ai_notes`.
- The usage log (`ai_requests`, written by `logAiRequest`) records **usage only**, never the question or answer.
- The admin AI page shows settings, the provider in use and usage numbers, never the content.
- Deleted messages and photos without captions are left out of what the AI reads.

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/api/chat/[id]/ai` | My private questions, the panel conversation, notes and today's limits |
| POST | `/api/chat/[id]/ai` | Asks a question (inline or panel) |
| POST | `/api/chat/[id]/ai/[itemId]` | Shares one of my private answers into the chat |
| DELETE | `/api/chat/[id]/ai/[itemId]` | Deletes one of my answers, or a note with `?kind=note` |
| POST | `/api/chat/[id]/ai/notes` | Writes study notes from the chat |
| GET, PATCH | `/api/admin/ai` | Admin: settings and usage / change settings |

## Troubleshooting

- **AI is unavailable:** check that the assistant is enabled at `/admin/ai` and that at least one
  provider key is configured on the server. Restart the dev server after changing environment
  variables.
- **A question is refused:** check whether it is about the skills in the swap and whether it asks
  for a prohibited long-form task. Guard refusals do not consume the daily question limit.
- **A shared answer cannot be posted:** the chat may be paused, read only or no longer shared by
  the two members. Private answers can still be deleted by the member who created them.
- **The answer is incomplete:** provider output is intentionally limited and checked by
  `checkAnswer`; ask for a shorter, specific explanation rather than requesting a whole project.

When changing the AI guard or provider fallback, update the unit tests for both refusal and success
paths. Do not log API keys, full prompts or private answers while diagnosing a provider failure.
