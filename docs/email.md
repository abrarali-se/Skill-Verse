# Email

App emails are sent through [Resend](https://resend.com) from `shared/email/send-email.ts`.
Sign-up confirmation and password reset emails are sent by **Supabase Auth**, not this code.

## Three kinds of mail

Each kind has its own sender, so people can tell at a glance what a mail is about.

| Kind | Default sender | Sent | Examples |
|---|---|---|---|
| `updates` | `Skill-Verse <updates@…>` | Only if the member kept email on in Preferences | Swap request received, swap accepted, session proposed, confirmed, declined, cancelled, reminders |
| `security` | `Skill-Verse Security <security@…>` | Always | Password changed, account suspended or restored |
| `team` | `Skill-Verse Team <team@…>` | Always | A message an admin writes to one member |

Times in mails are shown in the **reader's own time zone** (from their preferences), for example
"Tuesday 25 November, 7:30 pm". Session mails include an **Add to Google Calendar** link.

## Where mails are sent from in the code

| File | Mails |
|---|---|
| `modules/peer-to-peer/server/swap-mail.ts` | Swap request, swap accepted, session proposed / confirmed / declined / cancelled |
| `shared/email/account-mail.ts` | Password changed, account status, message from the team |
| `app/api/cron/session-reminders/route.ts` | Reply reminders and "starting soon" |
| `shared/email/member-mail.ts` | Loads recipients (email, first name, time zone, email choice) and sends in bulk |
| `shared/email/email-layout.ts` | The shared HTML layout |

`sendEmail` **never throws**. If a mail fails, it logs and returns `false`, so the action that
triggered it (accepting a swap, for example) still succeeds.

## Session reminders

`GET /api/cron/session-reminders` is called **every 5 minutes** by a scheduler with the header
`Authorization: Bearer <CRON_SECRET>`. It sends:

- **Reply reminder:** a session proposal still unanswered after 60 minutes gets one reminder.
- **Starting soon:** a session starting within the next 12 minutes, if it was booked at least
  an hour ahead.

Each reminder is marked as sent **before** it goes out, so overlapping runs never send twice.

## Environment variables

| Variable | Required | Default |
|---|---|---|
| `RESEND_API_KEY` | Yes, to send any mail | none (mails are skipped and logged) |
| `NEXT_PUBLIC_SITE_URL` | Yes in production | `VERCEL_PROJECT_PRODUCTION_URL`, then `http://localhost:3000` |
| `EMAIL_DOMAIN` | No | `skill-verse.tech` |
| `EMAIL_FROM_UPDATES` / `EMAIL_FROM_SECURITY` / `EMAIL_FROM_TEAM` | No | Built from `EMAIL_DOMAIN` |
| `EMAIL_REPLY_TO` | No | Replies go to the sender |
| `EMAIL_SUPPORT` | No | Support inbox for replies to team and security mails |
| `CRON_SECRET` | Yes, for reminders | none (the reminder route refuses every call) |

The sending domain must be verified in Resend.

## Checking it works

Admins can open the **email status** check (`GET /api/admin/email-status`) to see whether this
deployment can send email. It shows what's configured without revealing any secret.

## Local verification checklist

When testing email locally:

1. Set `RESEND_API_KEY` and verify the sending domain in Resend, or leave the key unset to confirm
  that the app skips mail without blocking the triggering action.
2. Set `NEXT_PUBLIC_SITE_URL` to the local origin used by the browser.
3. Trigger one account or swap action and check the server logs for the delivery result.
4. Use the admin email-status check to confirm configuration without printing secrets.
5. Test a reminder with the exact `Authorization: Bearer <CRON_SECRET>` header before scheduling
  the job.

Email delivery is asynchronous from the member's point of view. A failed message should be
investigated through logs and the provider dashboard; it should not be retried by repeating a
state-changing action such as accepting a swap.
