export type View = "directory" | "audit" | "admins";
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
