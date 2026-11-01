export type View = "directory" | "admins" | "verification" | "moderation" | "audit";
export type UserStatus = "Active" | "Pending" | "Suspended";
export type UserRole = "User" | "Admin";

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
    university: boolean;
    trust: number;
    trustBreakdown: {
        skillSwaps: number;
        mentoring: number | null;
        projects: number | null;
        aiLearning: number | null;
    };
    joined: string;
    activity: string;
    color: string;
}

export const users: User[] = [];