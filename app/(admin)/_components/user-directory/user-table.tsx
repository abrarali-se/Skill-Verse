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
        student: "text-[#4c6759] bg-[#edf2ef]",
        instructor: "text-[#6a5427] bg-[#fbf2dc]",
        mentor: "text-[#445f78] bg-[#e9f1f7]",
    };

    const statusColors: Record<string, { bg: string; text: string }> = {
        active: { bg: "bg-[#46a36f]", text: "text-[#337b55]" },
        pending: { bg: "bg-[#e1a843]", text: "text-[#a67528]" },
        suspended: { bg: "bg-[#cf655b]", text: "text-[#b25249]" },
    };

    return (
        <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[840px] text-left border-collapse">
                <thead>
                    <tr className="bg-auth-surface-muted/50 dark:bg-auth-surface-muted/5 border-b border-auth-border">
                        <th className="py-3 px-5 text-[9px] font-extrabold tracking-wider text-auth-muted uppercase">
                            User profile
                        </th>
                        <th className="py-3 px-3 text-[9px] font-extrabold tracking-wider text-auth-muted uppercase">
                            Assigned role
                        </th>
                        <th className="py-3 px-3 text-[9px] font-extrabold tracking-wider text-auth-muted uppercase">
                            Account status
                        </th>
                        <th className="py-3 px-3 text-[9px] font-extrabold tracking-wider text-auth-muted uppercase">
                            Trust score
                        </th>
                        <th className="py-3 px-3 text-[9px] font-extrabold tracking-wider text-auth-muted uppercase">
                            Last online
                        </th>
                        <th aria-label="Action triggers" className="py-3 pr-5 text-right" />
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
                                className={`group cursor-pointer transition-colors duration-100 hover:bg-auth-primary-soft/30 dark:hover:bg-auth-surface-muted/10 ${isSelected ? "bg-auth-primary-soft/50 dark:bg-auth-surface-muted/20" : ""
                                    }`}
                            >
                                {/* User Info Column */}
                                <td className="py-3.5 px-5">
                                    <div className="flex items-center gap-3.5 max-w-[280px]">
                                        <span
                                            className={`grid size-[35px] select-none place-items-center rounded-xl text-[11px] font-extrabold ${avatarColors[user.color] || avatarColors.sage
                                                }`}
                                        >
                                            {user.initials}
                                        </span>
                                        <div className="flex flex-col min-w-0">
                                            <strong className="flex items-center gap-1.5 text-[12px] font-extrabold text-auth-foreground group-hover:text-auth-primary transition-colors">
                                                {user.name}
                                                {user.verified && (
                                                    <i
                                                        title="Identity Verified"
                                                        className="grid size-4 place-items-center rounded-full bg-auth-primary text-white"
                                                    >
                                                        <AdminIcon name="check" size={9} />
                                                    </i>
                                                )}
                                            </strong>
                                            <span className="text-[10px] text-auth-muted truncate mt-0.5">
                                                {user.email}
                                            </span>
                                        </div>
                                    </div>
                                </td>

                                {/* Role Column */}
                                <td className="py-3.5 px-3">
                                    <span
                                        className={`inline-block rounded-md px-2.5 py-1 text-[9px] font-extrabold tracking-wide uppercase ${roleColors[user.role.toLowerCase()] || ""
                                            }`}
                                    >
                                        {user.role}
                                    </span>
                                </td>

                                {/* Status Column */}
                                <td className="py-3.5 px-3">
                                    <span className={`inline-flex items-center gap-1.5 text-[10px] font-semibold ${statusStyle?.text}`}>
                                        <span className={`size-1.5 rounded-full ${statusStyle?.bg}`} />
                                        {user.status}
                                    </span>
                                </td>

                                {/* Trust Score Column */}
                                <td className="py-3.5 px-3">
                                    <div className="flex items-center gap-2.5 max-w-[90px]">
                                        <progress
                                            max="100"
                                            value={user.trust}
                                            className={`h-1.5 w-12 rounded-full overflow-hidden bg-auth-border [&::-webkit-progress-bar]:bg-auth-border [&::-webkit-progress-value]:rounded-full [&::-moz-progress-bar]:rounded-full ${user.trust >= 80
                                                    ? "[&::-webkit-progress-value]:bg-[#4a9d6d] [&::-moz-progress-bar]:bg-[#4a9d6d]"
                                                    : user.trust >= 60
                                                        ? "[&::-webkit-progress-value]:bg-[#d39a41] [&::-moz-progress-bar]:bg-[#d39a41]"
                                                        : "[&::-webkit-progress-value]:bg-[#cc655d] [&::-moz-progress-bar]:bg-[#cc655d]"
                                                }`}
                                        />
                                        <b
                                            className={`text-[10px] font-bold ${user.trust >= 80
                                                    ? "text-[#357b54]"
                                                    : user.trust >= 60
                                                        ? "text-[#9b702e]"
                                                        : "text-[#a14b45]"
                                                }`}
                                        >
                                            {user.trust}
                                        </b>
                                    </div>
                                </td>

                                {/* Last Active Column */}
                                <td className="py-3.5 px-3">
                                    <span className="text-[10px] text-auth-muted font-medium">
                                        {user.activity}
                                    </span>
                                </td>

                                {/* Action Column */}
                                <td className="py-3.5 pr-5 text-right" onClick={(e) => e.stopPropagation()}>
                                    <button
                                        onClick={() => onSelect(user)}
                                        className="inline-flex h-[28px] items-center gap-1 px-3.5 rounded-md border border-auth-border bg-auth-surface hover:bg-auth-primary hover:text-white hover:border-auth-action-border text-[9px] font-bold text-auth-secondary-foreground shadow-xs transition-all duration-150"
                                    >
                                        View <AdminIcon name="chevron" size={10} className="group-hover:translate-x-0.5 transition-transform" />
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {rows.length === 0 && (
                <div className="flex flex-col items-center justify-center p-14 text-center">
                    <div className="size-11 rounded-full bg-auth-surface-muted flex items-center justify-center text-auth-subtle mb-3">
                        <AdminIcon name="search" size={20} />
                    </div>
                    <p className="text-[12px] text-auth-muted font-medium">
                        No matching users match the active filter criteria.
                    </p>
                </div>
            )}
        </div>
    );
}