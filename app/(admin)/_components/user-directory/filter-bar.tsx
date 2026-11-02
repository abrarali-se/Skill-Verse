"use client";

import { useState } from "react";
import { AdminIcon } from "../admin-icon";

interface FilterBarProps {
    search: string;
    setSearch: (value: string) => void;
    role: string;
    setRole: (value: string) => void;
    status: string;
    setStatus: (value: string) => void;
    verification: string;
    setVerification: (value: string) => void;
}

export function FilterBar({
    search,
    setSearch,
    role,
    setRole,
    status,
    setStatus,
    verification,
    setVerification,
}: FilterBarProps) {
    const [moreOpen, setMoreOpen] = useState(false);

    return (
        <div className="filter-area">
            <div className="admin-filters">
                {/* Core Quick-Search Box */}
                <label className="admin-search">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-auth-subtle">
                        <AdminIcon name="search" size={16} />
                    </span>
                    <input
                        type="text"
                        placeholder="Search name, email, or SV code ID..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </label>

                {/* Fast Action Filters */}
                <div className="filter-selects">
                    <label>
                        <span>Role</span>
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                        >
                            <option>All roles</option>
                            <option>User</option>
                            <option>Admin</option>
                            <option>Instructor</option>
                            <option>Mentor</option>
                        </select>
                    </label>

                    <label>
                        <span>Status</span>
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option>All statuses</option>
                            <option>Active</option>
                            <option>Suspended</option>
                        </select>
                    </label>

                    <button
                        onClick={() => setMoreOpen((v) => !v)}
                        className={`filter-button ${moreOpen ? "active" : ""}`}
                    >
                        <AdminIcon name="filter" size={15} />
                        More filters
                    </button>
                </div>
            </div>

            {/* Advanced Filter Drawer Tray */}
            {moreOpen && (
                <div className="advanced-filters">
                    <label>
                        <span>
                            Verification Badge
                        </span>
                        <select
                            value={verification}
                            onChange={(e) => setVerification(e.target.value)}
                        >
                            <option>All users</option>
                            <option>Email verified</option>
                            <option>University verified</option>
                            <option>Not verified</option>
                        </select>
                    </label>

                    <label>
                        <span>
                            Trust Level Rating
                        </span>
                        <select>
                            <option>Any score</option>
                            <option>80–100 · High</option>
                            <option>60–79 · Medium</option>
                            <option>Below 60 · Low</option>
                        </select>
                    </label>

                    <label>
                        <span>
                            Registration Window
                        </span>
                        <select >
                            <option>Any time</option>
                            <option>Last 7 days</option>
                            <option>Last 30 days</option>
                            <option>This year</option>
                        </select>
                    </label>

                    <button
                        onClick={() => {
                            setRole("All roles");
                            setStatus("All statuses");
                            setVerification("All users");
                        }}
                    >
                        Clear filter configurations
                    </button>
                </div>
            )}
        </div>
    );
}