/**
 * Example records for admin pages whose backend isn't built yet.
 *
 * To connect a page: replace the body of its fetch function with an adminFetch call,
 * keep the return type, and remove the page's <SampleNote />. Nothing else has to change.
 */

const hoursAgo = (hours: number) => new Date(Date.UTC(2026, 10, 4, 12) - hours * 3_600_000).toISOString();

export interface ActivityRow {
  id: string;
  user: string;
  email: string;
  event: string;
  detail: string;
  category: "Account" | "Skills" | "Swaps" | "Security";
  createdAt: string;
}

const ACTIVITY: ActivityRow[] = [
  { id: "a1", user: "Example User One", email: "user.one@example.com", event: "Signed in", detail: "Email and password, Chrome on Windows", category: "Security", createdAt: hoursAgo(1) },
  { id: "a2", user: "Example User Two", email: "user.two@example.com", event: "Posted a skill offer", detail: "Teaching: React basics", category: "Skills", createdAt: hoursAgo(3) },
  { id: "a3", user: "Example User Three", email: "user.three@example.com", event: "Requested a swap", detail: "SQL in exchange for Figma", category: "Swaps", createdAt: hoursAgo(6) },
  { id: "a4", user: "Example User One", email: "user.one@example.com", event: "Updated profile", detail: "Changed bio and photo", category: "Account", createdAt: hoursAgo(20) },
  { id: "a5", user: "Example User Four", email: "user.four@example.com", event: "Failed sign-in", detail: "Three wrong passwords in a row", category: "Security", createdAt: hoursAgo(26) },
  { id: "a6", user: "Example User Two", email: "user.two@example.com", event: "Completed a session", detail: "One hour with Example User Three", category: "Swaps", createdAt: hoursAgo(49) },
  { id: "a7", user: "Example User Five", email: "user.five@example.com", event: "Created an account", detail: "Signed up with Google", category: "Account", createdAt: hoursAgo(72) },
];

/** Shameel: replace with adminFetch(`/api/admin/users/${userId}/activity`). */
export async function fetchUserActivity(userId: string): Promise<ActivityRow[]> {
  void userId;
  return ACTIVITY.slice(0, 5);
}

/** Shameel: replace with adminFetch("/api/admin/activity"). */
export async function fetchAllActivity(): Promise<ActivityRow[]> {
  return ACTIVITY;
}

export type OfferStatus = "Pending" | "Approved" | "Rejected";

export interface SkillOfferRow {
  id: string;
  user: string;
  teach: string;
  learn: string;
  level: string;
  status: OfferStatus;
  createdAt: string;
}

const OFFERS: SkillOfferRow[] = [
  { id: "o1", user: "Example User Two", teach: "React basics", learn: "UI design", level: "Beginner", status: "Pending", createdAt: hoursAgo(3) },
  { id: "o2", user: "Example User Three", teach: "SQL", learn: "Figma", level: "Intermediate", status: "Pending", createdAt: hoursAgo(8) },
  { id: "o3", user: "Example User One", teach: "Public speaking", learn: "Python", level: "Beginner", status: "Approved", createdAt: hoursAgo(30) },
  { id: "o4", user: "Example User Four", teach: "Excel", learn: "Data analysis", level: "Advanced", status: "Approved", createdAt: hoursAgo(52) },
  { id: "o5", user: "Example User Five", teach: "Unrelated promotion", learn: "Anything", level: "Beginner", status: "Rejected", createdAt: hoursAgo(90) },
];

/** Shameel: replace with adminFetch("/api/admin/peer/offers"). */
export async function fetchSkillOffers(): Promise<SkillOfferRow[]> {
  return OFFERS;
}

export interface UserRequestRow {
  id: string;
  user: string;
  type: "Support" | "Account recovery" | "Report" | "Data removal";
  summary: string;
  status: "Open" | "In progress" | "Closed";
  createdAt: string;
}

export const SAMPLE_REQUESTS: UserRequestRow[] = [
  { id: "r1", user: "Example User Four", type: "Account recovery", summary: "Can't reach the email on the account", status: "Open", createdAt: hoursAgo(5) },
  { id: "r2", user: "Example User Two", type: "Report", summary: "Partner missed two sessions without notice", status: "Open", createdAt: hoursAgo(14) },
  { id: "r3", user: "Example User One", type: "Support", summary: "Profile photo won't upload", status: "In progress", createdAt: hoursAgo(28) },
  { id: "r4", user: "Example User Five", type: "Data removal", summary: "Asked for the account to be deleted", status: "Closed", createdAt: hoursAgo(80) },
];

export interface SwapSessionRow {
  id: string;
  partners: string;
  skills: string;
  scheduledFor: string;
  status: "Scheduled" | "Completed" | "Cancelled";
}

export const SAMPLE_SESSIONS: SwapSessionRow[] = [
  { id: "s1", partners: "Example User Two and Example User Three", skills: "React basics for SQL", scheduledFor: hoursAgo(-20), status: "Scheduled" },
  { id: "s2", partners: "Example User One and Example User Four", skills: "Public speaking for Excel", scheduledFor: hoursAgo(-44), status: "Scheduled" },
  { id: "s3", partners: "Example User Two and Example User Five", skills: "UI design for Python", scheduledFor: hoursAgo(49), status: "Completed" },
  { id: "s4", partners: "Example User Three and Example User Four", skills: "Figma for data analysis", scheduledFor: hoursAgo(96), status: "Cancelled" },
];

export type NotificationKind = "Report" | "Security" | "Signup" | "Admin";

export interface NotificationRow {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  href: string;
  createdAt: string;
}

const NOTIFICATIONS: NotificationRow[] = [
  { id: "n1", kind: "Report", title: "New user report", detail: "Example User Two reported a missed session", href: "/admin/users/requests", createdAt: hoursAgo(1) },
  { id: "n2", kind: "Security", title: "Repeated failed sign-ins", detail: "Example User Four: three wrong passwords in a row", href: "/admin/users/activity", createdAt: hoursAgo(4) },
  { id: "n3", kind: "Signup", title: "New account", detail: "Example User Five joined with Google", href: "/admin/users", createdAt: hoursAgo(9) },
  { id: "n4", kind: "Admin", title: "Access changed", detail: "An administrator's level was changed to Editor", href: "/admin/logs", createdAt: hoursAgo(26) },
  { id: "n5", kind: "Report", title: "Skill offer flagged", detail: "An offer was flagged as unrelated promotion", href: "/admin/peer/offers", createdAt: hoursAgo(40) },
  { id: "n6", kind: "Signup", title: "New account", detail: "Example User Three verified their email", href: "/admin/users", createdAt: hoursAgo(70) },
];

/** Shameel: replace with adminFetch("/api/admin/notifications"). */
export async function fetchNotifications(): Promise<NotificationRow[]> {
  return NOTIFICATIONS;
}
