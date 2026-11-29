/**
 * Example records for admin pages whose backend isn't built yet.
 *
 * To connect a page: replace the body of its fetch function with an adminFetch call,
 * keep the return type, and remove the page's <SampleNote />. Nothing else has to change.
 */

import { adminFetch } from "@/lib/admin-api";

// Keep the sample clock fixed so server and client render identical timestamps.
const SAMPLE_TIME = Date.UTC(2026, 10, 4, 12);
const hoursAgo = (hours: number): string => new Date(SAMPLE_TIME - hours * 3_600_000).toISOString();

export interface ActivityRow {
  id: string;
  user: string;
  email: string;
  event: string;
  detail: string;
  category: "Account" | "Skills" | "Swaps" | "Security";
  createdAt: string;
}

export async function fetchUserActivity(userId: string): Promise<ActivityRow[]> {
  return adminFetch<ActivityRow[]>(`/api/admin/users/${userId}/activity`);
}

export async function fetchAllActivity(): Promise<ActivityRow[]> {
  return adminFetch<ActivityRow[]>("/api/admin/activity");
}

export interface UserRequestRow {
  id: string;
  user: string;
  type: "Support" | "Account recovery" | "Report" | "Data removal";
  summary: string;
  status: "Open" | "In progress" | "Closed";
  createdAt: string;
}

export const SAMPLE_REQUESTS = [
  { id: "r1", user: "Example User Four", type: "Account recovery", summary: "Can't reach the email on the account", status: "Open", createdAt: hoursAgo(5) },
  { id: "r2", user: "Example User Two", type: "Report", summary: "Partner missed two sessions without notice", status: "Open", createdAt: hoursAgo(14) },
  { id: "r3", user: "Example User One", type: "Support", summary: "Profile photo won't upload", status: "In progress", createdAt: hoursAgo(28) },
  { id: "r4", user: "Example User Five", type: "Data removal", summary: "Asked for the account to be deleted", status: "Closed", createdAt: hoursAgo(80) },
] satisfies UserRequestRow[];

export interface SwapSessionRow {
  id: string;
  partners: string;
  skills: string;
  scheduledFor: string;
  status: "Scheduled" | "Completed" | "Cancelled";
}

export const SAMPLE_SESSIONS = [
  { id: "s1", partners: "Example User Two and Example User Three", skills: "React basics for SQL", scheduledFor: hoursAgo(-20), status: "Scheduled" },
  { id: "s2", partners: "Example User One and Example User Four", skills: "Public speaking for Excel", scheduledFor: hoursAgo(-44), status: "Scheduled" },
  { id: "s3", partners: "Example User Two and Example User Five", skills: "UI design for Python", scheduledFor: hoursAgo(49), status: "Completed" },
  { id: "s4", partners: "Example User Three and Example User Four", skills: "Figma for data analysis", scheduledFor: hoursAgo(96), status: "Cancelled" },
] satisfies SwapSessionRow[];

export type NotificationKind = "Report" | "Security" | "Signup" | "Admin";

export interface NotificationRow {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  href: string;
  createdAt: string;
  read: boolean;
}
export async function fetchNotifications(): Promise<NotificationRow[]> {
  return adminFetch<NotificationRow[]>("/api/admin/notifications");
}
