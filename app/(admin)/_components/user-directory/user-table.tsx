"use client";

import { AdminAvatar } from "../admin-avatar";
import { AdminIcon } from "../admin-icon";
import { type User } from "../data-store";

interface UserTableProps {
    rows: User[];
    selected: User | null;
    loading: boolean;
    onSelect: (user: User) => void;
}

function trustTone(score: number) {
    return score >= 80 ? "high" : score >= 60 ? "medium" : "low";
}

export function UserTable({ rows, selected, loading, onSelect }: UserTableProps) {
    if (loading && rows.length === 0) {
        return (
            <div className="ad-table-loading" role="status" aria-label="Loading users">
                {[0, 1, 2, 3, 4].map((row) => <span className="sv-skeleton" key={row} />)}
            </div>
        );
    }

    if (rows.length === 0) {
        return (
            <div className="ad-empty">
                <AdminIcon name="search" size={22} />
                <strong>No users found</strong>
                <p>Try a different search or clear your filters.</p>
            </div>
        );
    }

    return (
        <div className="ad-table-wrap">
            <table className="ad-table">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>Profile</th>
                        <th>Account</th>
                        <th>Trust score</th>
                        <th>Last activity</th>
                        <th><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((user, index) => (
                        <tr
                            key={user.id}
                            data-selected={selected?.id === user.id}
                            style={{ animationDelay: `${Math.min(index, 8) * 24}ms` }}
                            onClick={() => onSelect(user)}
                        >
                            <td>
                                <div className="ad-user-cell">
                                    <AdminAvatar url={user.avatarUrl} initials={user.initials} />
                                    <span>
                                        <strong>
                                            {user.name}
                                            {user.verified && <i title="Email verified"><AdminIcon name="check" size={10} /></i>}
                                        </strong>
                                        <small>{user.email}</small>
                                    </span>
                                </div>
                            </td>
                            <td data-label="Profile">
                                <div className="ad-meter" data-tone={user.profileCompletion === 100 ? "high" : "medium"}>
                                    <i><b style={{ width: `${user.profileCompletion}%` }} /></i>
                                    <span>{user.profileCompletion}%</span>
                                </div>
                            </td>
                            <td data-label="Account">
                                <div className="ad-account-cell">
                                    <span className="ad-status" data-status={user.status}><i />{user.status}</span>
                                    <small>{user.role}</small>
                                </div>
                            </td>
                            <td data-label="Trust score">
                                <div className="ad-meter" data-tone={trustTone(user.trust)}>
                                    <i><b style={{ width: `${user.trust}%` }} /></i>
                                    <span>{user.trust}</span>
                                </div>
                            </td>
                            <td data-label="Last activity"><span className="ad-muted-cell">{user.activity}</span></td>
                            <td className="ad-view-cell">
                                <button
                                    aria-label={`View ${user.name}`}
                                    className="ad-icon-btn"
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onSelect(user);
                                    }}
                                >
                                    <AdminIcon name="chevron" size={16} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
