import type { AuditRow } from "@/lib/admin-log";

export type UserStatus = "Active" | "Pending" | "Suspended";
export type UserRole = "User" | "Admin";

/** A row in the user directory. */
export interface User {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl: string | null;
  role: UserRole;
  status: UserStatus;
  verified: boolean;
  profileCompletion: number;
  trust: number;
  joined: string;
  activity: string;
}

/** Everything the user details page shows. */
export interface UserDetails {
  id: string;
  name: string;
  email: string;
  username: string | null;
  bio: string | null;
  initials: string;
  avatarUrl: string | null;
  role: UserRole;
  isRoot: boolean;
  status: UserStatus;
  verified: boolean;
  providers: string[];
  profileComplete: boolean;
  trust: number;
  joinedAt: string;
  lastSignInAt: string | null;
  skills: { teach: string[]; learn: string[] };
  counts: { offers: number; sessions: number };
  history: AuditRow[];
}

export interface OverviewTotals {
  users: number;
  newThisWeek: number;
  activeThisWeek: number;
  verified: number;
  suspended: number;
  admins: number;
  offers: number;
  sessions: number;
  reports: number;
}

export interface SignupDay {
  date: string;
  label: string;
  count: number;
}

export interface Overview {
  totals: OverviewTotals;
  signups: SignupDay[];
  recent: AuditRow[];
}
