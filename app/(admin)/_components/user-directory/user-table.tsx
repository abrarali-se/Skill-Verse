"use client";

import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";

interface UserTableProps {
    rows: User[];
    selected: User | null;
    onSelect: (user: User) => void;
}

export function UserTable({ rows, selected, onSelect }: UserTableProps) {
    return (
        <div className="admin-table-wrap w-full overflow-x-auto">
            <table className="admin-table">
                <thead>
                    <tr className="border-b border-auth-border bg-auth-surface-muted/50 dark:bg-auth-surface-muted/5">
                        {["User", "Profile", "Account", "Trust score", "Last login", ""].map((heading) => (
                            <th key={heading} className="px-3 py-3 text-[9px] font-extrabold uppercase tracking-wider text-auth-muted first:pl-5 last:pr-5">
                                {heading}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-auth-border/70">
                    {rows.map((user) => {
                        const isSelected = selected?.id === user.id;
                        return (
                            <tr
                                key={user.id}
                                onClick={() => onSelect(user)}
                                className={`group cursor-pointer transition-colors duration-100 hover:bg-auth-primary-soft/30 dark:hover:bg-auth-surface-muted/10 ${isSelected ? "bg-auth-primary-soft/50 dark:bg-auth-surface-muted/20" : ""}`}
                            >
                                <td>
                                    <div className="user-cell">
                                        <span className={`user-avatar avatar-${user.color}`}>
                                            {user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user.initials}
                                        </span>
                                        <span>
                                            <strong>
                                                {user.name} {user.verified && <i title="Email verified"><AdminIcon name="check" size={10} /></i>}
                                            </strong>
                                            <small>
                                                {user.email}
                                            </small>
                                        </span>
                                    </div>
                                </td>

                                <td>
                                    <div className={`profile-completion profile-${user.profileCompletion === 100 ? "complete" : "incomplete"}`}>
                                        <progress max="100" value={user.profileCompletion} />
                                        <b>{user.profileCompletion}%</b>
                                        <small>{user.profileCompletion === 100 ? "Complete" : "Incomplete"}</small>
                                    </div>
                                </td>

                                <td>
                                    <div className="account-cell">
                                        <span className={`admin-status status-${user.status.toLowerCase()}`}><i />{user.status}</span>
                                        <small>{user.role}</small>
                                    </div>
                                </td>

                                <td>
                                    <div className={`trust-score trust-${user.trust >= 80 ? "high" : user.trust >= 60 ? "medium" : "low"}`}>
                                        <progress aria-label={`Trust score: ${user.trust} out of 100`} max="100" value={user.trust} />
                                        <b>{user.trust}</b>
                                    </div>
                                </td>

                                <td>
                                    <div className="login-cell">
                                        <strong>{user.activity}</strong>
                                        <small>{user.joined}</small>
                                    </div>
                                </td>

                                <td>
                                    <button aria-label={`View ${user.name}`} className="view-user-button" type="button" onClick={(event) => { event.stopPropagation(); onSelect(user); }}>
                                        View <AdminIcon name="chevron" size={14} />
                                    </button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            {rows.length === 0 && (
                <div className="empty-state">No users match the selected filters.</div>
            )}
        </div>
    );
}
