"use client";

import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";

interface UserTableProps {
    rows: User[];
    selected: User | null;
    onSelect: (user: User) => void;
}

export function UserTable({ rows, selected, onSelect }: UserTableProps) {
    const avatarColors: Record<string, string> = {
        sage: "bg-[#dcefe4] text-[#286849]",
        sand: "bg-[#f4e8cf] text-[#735b2e]",
        blue: "bg-[#dceaf1] text-[#385f75]",
        rose: "bg-[#f4dfe1] text-[#8a4b50]",
        violet: "bg-[#e9e0f1] text-[#66517d]",
        amber: "bg-[#f6e7c9] text-[#805b26]",
    };

    const roleColors: Record<string, string> = {
        user: "text-[#4c6759] bg-[#edf2ef]",
        admin: "text-[#6a5427] bg-[#fbf2dc]",
    };

    const statusColors: Record<string, { bg: string; text: string }> = {
        active: { bg: "bg-[#46a36f]", text: "text-[#337b55]" },
        pending: { bg: "bg-[#e1a843]", text: "text-[#a67528]" },
        suspended: { bg: "bg-[#cf655b]", text: "text-[#b25249]" },
    };

    return (
        <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse text-left">
                <thead>
                    <tr className="border-b border-auth-border bg-auth-surface-muted/50 dark:bg-auth-surface-muted/5">
                        {["User profile", "Verification", "Profile", "Assigned role", "Account status", "Trust score", "Last online", "Actions"].map((heading) => (
                            <th key={heading} className="px-3 py-3 text-[9px] font-extrabold uppercase tracking-wider text-auth-muted first:pl-5 last:pr-5">
                                {heading}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-auth-border/70">
                    {rows.map((user) => {
                        const isSelected = selected?.id === user.id;
                        const statusStyle = statusColors[user.status.toLowerCase()];
                        return (
                            <tr
                                key={user.id}
                                onClick={() => onSelect(user)}
                                className={`group cursor-pointer transition-colors duration-100 hover:bg-auth-primary-soft/30 dark:hover:bg-auth-surface-muted/10 ${isSelected ? "bg-auth-primary-soft/50 dark:bg-auth-surface-muted/20" : ""}`}
                            >
                                <td className="px-5 py-3.5">
                                    <div className="flex max-w-[280px] items-center gap-3.5">
                                        <span className={`grid size-[35px] shrink-0 place-items-center rounded-xl text-[11px] font-extrabold ${avatarColors[user.color] || avatarColors.sage}`}>
                                            {user.initials}
                                        </span>
                                        <div className="flex min-w-0 flex-col">
                                            <strong className="flex items-center gap-1.5 text-[12px] font-extrabold text-auth-foreground transition-colors group-hover:text-auth-primary">
                                                {user.name}
                                            </strong>
                                            <span className="mt-0.5 truncate text-[10px] text-auth-muted">
                                                {user.email}
                                            </span>
                                        </div>
                                    </div>
                                </td>

                                <td className="px-3 py-3.5">
                                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold ${user.verified ? "border-[#b9dfc8] bg-[#eaf7ef] text-[#337b55]" : "border-[#f0d99c] bg-[#fff8e6] text-[#9b702e]"}`}>
                                        <AdminIcon name={user.verified ? "check" : "warning"} size={11} />
                                        {user.verified ? "Email Verified" : "Email Unverified"}
                                    </span>
                                </td>

                                <td className="px-3 py-3.5">
                                    <div className="w-[125px]">
                                        <div className="mb-1 flex items-center justify-between gap-2 text-[9px] font-bold">
                                            <span className={user.profileCompletion === 100 ? "text-[#337b55]" : "text-[#9b702e]"}>
                                                {user.profileCompletion}% Complete
                                            </span>
                                        </div>
                                        <div className="h-1.5 overflow-hidden rounded-full bg-auth-border">
                                            <div className={`h-full rounded-full ${user.profileCompletion === 100 ? "bg-[#46a36f]" : "bg-[#e1a843]"}`} style={{ width: `${user.profileCompletion}%` }} />
                                        </div>
                                    </div>
                                </td>

                                <td className="px-3 py-3.5">
                                    <span className={`inline-block rounded-md px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide ${roleColors[user.role.toLowerCase()] || ""}`}>
                                        {user.role}
                                    </span>
                                </td>

                                <td className="px-3 py-3.5">
                                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${statusStyle?.text}`}>
                                        <span className={`size-1.5 rounded-full ${statusStyle?.bg}`} />
                                        {user.status}
                                    </span>
                                </td>

                                <td className="px-3 py-3.5">
                                    <div className="flex max-w-[90px] items-center gap-2.5">
                                        <progress max="100" value={user.trust} className={`h-1.5 w-12 overflow-hidden rounded-full bg-auth-border [&::-webkit-progress-bar]:bg-auth-border [&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:rounded-full ${user.trust >= 80 ? "[&::-webkit-progress-value]:bg-[#4a9d6d] [&::-moz-progress-bar]:bg-[#4a9d6d]" : user.trust >= 60 ? "[&::-webkit-progress-value]:bg-[#d39a41] [&::-moz-progress-bar]:bg-[#d39a41]" : "[&::-webkit-progress-value]:bg-[#cc655d] [&::-moz-progress-bar]:bg-[#cc655d]"}`} />
                                        <b className="text-[10px] font-bold text-auth-muted">{user.trust}</b>
                                    </div>
                                </td>

                                <td className="px-3 py-3.5 text-[10px] text-auth-muted">{user.activity}</td>

                                <td className="px-3 py-3.5 pr-5">
                                    <div className="flex items-center justify-end gap-1.5">
                                        <button type="button" className="rounded-md border border-auth-border px-2.5 py-1.5 text-[9px] font-bold text-auth-secondary-foreground transition-colors hover:bg-auth-surface-muted" onClick={(event) => { event.stopPropagation(); onSelect(user); }}>
                                            View
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
