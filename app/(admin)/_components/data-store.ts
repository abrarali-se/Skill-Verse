export type View = "directory" | "admins" | "verification" | "moderation" | "audit";
export type UserStatus = "Active" | "Pending" | "Suspended";
export type UserRole = "Student" | "Instructor" | "Mentor";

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

export const users: User[] = [
    {
        id: "SV-2048",
        name: "Abrar Ali",
        email: "abrar@students.riphah.edu.pk",
        initials: "AA",
        role: "Student",
        status: "Active",
        verified: true,
        university: true,
        trust: 92,
        joined: "12 Sep 2025",
        activity: "2 min ago",
        color: "sage",
    },
    {
        id: "SV-2047",
        name: "Mahnoor Fatima",
        email: "mahnoor.fatima@gmail.com",
        initials: "MF",
        role: "Instructor",
        status: "Pending",
        verified: true,
        university: false,
        trust: 86,
        joined: "11 Sep 2025",
        activity: "18 min ago",
        color: "sand",
    },
    {
        id: "SV-2046",
        name: "Saad Ali",
        email: "saad@students.riphah.edu.pk",
        initials: "SA",
        role: "Mentor",
        status: "Active",
        verified: true,
        university: true,
        trust: 95,
        joined: "10 Sep 2025",
        activity: "1 hr ago",
        color: "blue",
    },
    {
        id: "SV-2045",
        name: "Hira Khan",
        email: "hirakhan@gmail.com",
        initials: "HK",
        role: "Student",
        status: "Suspended",
        verified: false,
        university: false,
        trust: 41,
        joined: "08 Sep 2025",
        activity: "3 days ago",
        color: "rose",
    },
    {
        id: "SV-2044",
        name: "Muhammad Shameel",
        email: "shameel@students.riphah.edu.pk",
        initials: "MS",
        role: "Student",
        status: "Active",
        verified: true,
        university: true,
        trust: 89,
        joined: "07 Sep 2025",
        activity: "4 hr ago",
        color: "violet",
    },
    {
        id: "SV-2043",
        name: "Zainab Noor",
        email: "zainab.noor@gmail.com",
        initials: "ZN",
        role: "Instructor",
        status: "Pending",
        verified: true,
        university: false,
        trust: 78,
        joined: "06 Sep 2025",
        activity: "Yesterday",
        color: "amber",
    },
];