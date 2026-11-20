# Skill-Verse features

The full list of what Skill-Verse does today. Keep it updated: add a line when a feature ships.

## Landing page

- Hero with animated background
- Platform modules overview with previews
- How it works (learning journey)
- FAQ
- Join call-to-action
- Light and dark theme switch
- Preloader
- Privacy policy and terms pages

## Sign-up and sign-in

- Sign up with email and password
- Sign in with Google
- Email verification link
- Forgot password and reset password
- Lockout after 5 wrong passwords (15 minutes)
- Rate limiting on sign-in and sign-up
- Safe redirect back after sign-in
- Suspended accounts can't sign in

## Onboarding

- Welcome setup steps
- Profile strength score
- Progress strip on phones

## Dashboard

- Profile, swap goals and sessions progress rings
- Weekly activity chart
- Give-and-take (time taught vs learned)
- Up next sessions
- Open chats
- My skills summary
- Trust Score card
- Finish setting up checklist
- How a swap works guide

## App shell and navigation

- Sidebar menu (desktop)
- Floating bottom tab bar with sliding highlight (phones)
- More menu on phones
- Global search for skills, people and pages (Ctrl K)
- Notification bell with unread count
- Live updates without reloading
- Online status heartbeat
- Account menu with profile completeness
- Return to call bar
- Light and dark mode

## My skills (swap posts)

- Post a skill to teach or to learn
- Pick from the skill catalog or add a new skill
- Level, experience, availability, format, session length, languages
- What you want in return, or open to anything
- Post strength score with tips
- Live preview of the Explore card
- Edit, pause, archive and remove posts
- Skill detail with views and request counts
- In-demand and taken-down labels

## Explore

- Shop-style skill cards with category poster
- Teach and learn tabs
- Search
- Filters for level, availability and category
- Phone filter sheet
- Listing details popup
- Send a swap request from a card
- Rating, Trust Score and level on each card

## Matches

- Smart matching by skills you teach and want
- Match score with reasons
- Sort by best match, Trust Score or online first
- Filters for online now, Trust Score, level and category
- Phone sort chips and filter sheet

## People and profiles

- Profile drawer
- Profile page with skills, reviews and stats
- Block and unblock
- Report a member
- Public portfolio page (/u/username)
- Portfolio entries: projects, work, certificates, awards, talks
- Year and skill tags on entries
- Banner, links, about and skills on the public page
- Empty states and a setup checklist for the owner

## Swap requests

- Send a request with a message
- Accept, decline or ignore
- Withdraw or cancel a swap
- Received, sent, active and history lists
- Notifications for every change

## Chat (swap room)

- One-to-one chat for each accepted swap
- Real-time messages
- Single tick for delivered
- Double tick for read
- Typing indicator
- Unread counts
- Send photos with a caption in one bubble
- Photo viewer
- Code blocks with copy
- Links detected
- Reply to a message
- Edit a message
- Delete for me and delete for everyone
- Copy a message
- React with emoji
- Pin messages for both
- Star messages for yourself
- Message info (sent, delivered, read)
- Select multiple messages
- Search in chat with next and previous
- Load earlier messages
- Day separators
- System messages for plan and session changes
- Drafts saved per chat
- Pin, mute and filter conversations
- Search conversations
- Custom chat wallpaper
- Report a message
- Chat paused by admin notice
- Full-screen chat on phones
- Back button returns to the chat list

## Chat AI assistant (@ai)

- Start a message with @ai to ask Skill-Verse AI
- "Ask AI" button under the message box adds @ai for you
- @ai is highlighted in the box, with a note on who will see the answer
- First @ai asks: Only me or Both of us (can remember the choice)
- Change it any time in the ⋯ menu: Ask each time, Only me, Both of us
- Shared: your question shows with an @ai chip, the answer as an AI message for both
- Private: question and answer show only on your screen, inside the chat
- Share a private answer in the chat later
- AI answers have their own style and AI avatar
- "AI is answering" shown to both people while it works
- Short answers about the swap's skills only; polite refusal for anything else
- Server-side checks block rule-breaking and "write a whole website" requests
- AI panel from the ✨ button, in place of the swap plan
- Panel works only with what's in the chat: notes, working plan, what we agreed, open questions
- One-click AI notes; copy or download (.md)
- Daily limits per member
- Gemini first, OpenRouter as backup, with automatic model fallback

## Swap plan (side panel)

- Shared goals for each person
- Mark goals done
- Swap balance (time given and received)
- Schedule a session
- Accept, decline or withdraw a session
- Upcoming and past sessions
- Join call button 10 minutes before start
- Pinned, starred, photos, links and code tabs
- Leave and edit a review
- Resizable panel, bottom sheet on phones

## Sessions

- Upcoming and past sessions list
- Next 7 days view
- Session details with topic and note
- Booked this week and attendance stats
- Join the call from a session
- Open the chat from a session

## Video calls

- Video calls through Jitsi (JaaS) with signed passes
- Private room for each swap
- Only the two swap partners can join
- Lobby with camera, microphone and mirror preview
- Device settings (camera, mic, speaker)
- Mute, camera, screen share, raise hand
- Reactions
- Tile and speaker view
- Full screen
- In-call chat
- Agenda with goals and booked time
- Private notes (copy and download)
- People panel
- Shared live whiteboard
- Keyboard shortcuts
- Rings your partner when you join
- Incoming call pop-up with Join
- One device per person (join here instead)
- Back button asks before leaving
- Return to call bar
- Feedback after the call (complete session and review)

## Trust and reviews

- Trust Score (0 to 100) from reviews, sessions, reliability, profile and time on the platform
- Penalty for upheld reports
- Trust Score history
- Star reviews with a written note

## Notifications

- In-app notifications for swaps, sessions, reviews, calls and reports
- Live toast pop-ups
- Mark read and mark all read
- Turn notifications off in preferences

## Account

- Edit profile, photo, headline, location and bio
- Username
- Portfolio editor
- Change password
- Signed-in devices, sign out others
- Theme preference
- Notification preferences
- Privacy and online status
- Time zone
- Help and support requests with answers

## Admin panel

- Separate admin sign-in with its own session (never replaces the member session)
- Access levels: full access, editor, viewer
- Optional two-step sign-in requirement
- Sign out after inactivity
- Overview with stats and sign-ups chart
- Users list with search and filters
- User details: profile, activity, admin history
- Suspend, reinstate, delete, end sessions
- Trust Score breakdown, manual adjustment and recalculate
- Activity logs
- Help requests: answer and change status
- Skill listings: take down and restore
- Swap requests: view and cancel
- Swap sessions: upcoming, missed, completed; cancel
- Skill catalog: skills and categories
- Reports: review, warn, close
- View reported chats, remove messages
- Pause and resume conversations
- Notifications feed (reports, requests, sign-ups, locked sign-ins, admin actions)
- Admins and access management
- Audit log of every admin action
- My account and password
- AI assistant page: on/off switches, daily limits, usage chart, request log
- Export on every page: CSV, Excel, PDF and JSON
- Export what's on screen or everything loaded
- Detailed audit log export (admin and target emails and IDs)
- Every export recorded in the audit log

## Security

- Admin access checked on the server
- Row level security on the database
- Private keys stay on the server
- Rate limits on reports, requests and sign-in, shared across servers (database-backed); AI and photo uploads included
- Safe uploads to own storage folder
- AI questions and answers are never shown to admins, only usage
- AI prompt rules against off-topic use and prompt injection

## Speed and code quality

- Pages open with data already there: each page's data is kept for the tab (and survives a reload), loaded early when you hover a menu link, and the common pages load quietly in the background
- Instant updates: accepting or declining swaps, hiding or removing skills, confirming or cancelling sessions, goals, pins, stars, edits and deletes show at once and are undone if saving fails
- Fewer waits on each page: the session check with the sign-in server runs at most once a minute per session
- Chat list and admin chats load in one database query instead of one per chat
- Photos are resized to the size they're shown at (AVIF/WebP)
- Large screens split into small files: chat, swap plan panel, sessions, account, dashboard, skill form, video call
- Automated tests: 126 unit tests (Vitest) and browser tests for every page, sign-in, APIs, skills, a full swap with live chat, and the admin panel (Playwright); see tests/README.md

## Coming in Part 2

- AI Tutor
- Mentoring and paid live classes
- Call recording
