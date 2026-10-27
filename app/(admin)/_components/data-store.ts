export type View = "directory" | "admins" | "verification" | "moderation" | "audit";
export type UserStatus = "Active" | "Pending" | "Suspended";
export type UserRole = "User" | "Admin";

export interface User {
    id: string;
    name: string;
    email: string;
    initials: string;
    role: UserRole;
    status: UserStatus;
    verified: boolean;
    university: boolean;
    trust: number;
    joined: string;
    activity: string;
    color: string;
}

export const users: User[] = [];