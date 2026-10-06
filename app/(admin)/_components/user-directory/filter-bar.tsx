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
        <div className="border-b border-auth-border bg-auth-surface">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3.5 p-4.5">
                {/* Core Quick-Search Box */}
                <div className="relative flex-1">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-auth-subtle">
                        <AdminIcon name="search" size={16} />
                    </span>
                    <input
                        type="text"
                        placeholder="Search name, email, or SV code ID..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full h-[39px] pl-10 pr-4 rounded-lg border border-auth-border bg-auth-surface text-[12px] text-auth-foreground placeholder:text-auth-placeholder outline-none focus:border-[#69a987] focus:ring-4 focus:ring-auth-focus-ring transition-all"
                    />
                </div>

                {/* Fast Action Filters */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                    <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            className="w-full sm:min-w-[120px] h-[39px] px-3 rounded-lg border border-auth-border bg-auth-surface text-[11px] font-semibold text-auth-secondary-foreground outline-none focus:border-[#69a987] transition-all"
                        >
                            <option>All roles</option>
                            <option>Student</option>
                            <option>Instructor</option>
                            <option>Mentor</option>
                        </select>
                    </div>

                    <div className="flex items-center gap-1.5 flex-1 sm:flex-initial">
                        <select
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            className="w-full sm:min-w-[120px] h-[39px] px-3 rounded-lg border border-auth-border bg-auth-surface text-[11px] font-semibold text-auth-secondary-foreground outline-none focus:border-[#69a987] transition-all"
                        >
                            <option>All statuses</option>
                            <option>Active</option>
                            <option>Pending</option>
                            <option>Suspended</option>
                        </select>
                    </div>

                    <button
                        onClick={() => setMoreOpen((v) => !v)}
                        className={`flex h-[39px] items-center gap-2 px-3.5 rounded-lg border text-[11px] font-bold transition-all ${moreOpen
                                ? "border-[#6aaa86] text-auth-primary bg-[#f1f8f4] dark:bg-auth-primary-soft/10"
                                : "border-auth-border text-auth-secondary-foreground hover:bg-auth-surface-muted"
                            }`}
                    >
                        <AdminIcon name="filter" size={15} />
                        More filters
                    </button>
                </div>
            </div>

            {/* Advanced Filter Drawer Tray */}
            {moreOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-auth-border/50 bg-auth-surface-muted/30 p-4.5">
                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-auth-muted">
                            Verification Badge
                        </span>
                        <select
                            value={verification}
                            onChange={(e) => setVerification(e.target.value)}
                            className="h-9 px-3 rounded-lg border border-auth-border bg-auth-surface text-[11px] text-auth-secondary-foreground outline-none"
                        >
                            <option>All users</option>
                            <option>Email verified</option>
                            <option>University verified</option>
                            <option>Not verified</option>
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-auth-muted">
                            Trust Level Rating
                        </span>
                        <select className="h-9 px-3 rounded-lg border border-auth-border bg-auth-surface text-[11px] text-auth-secondary-foreground outline-none">
                            <option>Any score</option>
                            <option>80–100 · High</option>
                            <option>60–79 · Medium</option>
                            <option>Below 60 · Low</option>
                        </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-auth-muted">
                            Registration Window
                        </span>
                        <select className="h-9 px-3 rounded-lg border border-auth-border bg-auth-surface text-[11px] text-auth-secondary-foreground outline-none">
                            <option>Any time</option>
                            <option>Last 7 days</option>
                            <option>Last 30 days</option>
                            <option>This year</option>
                        </select>
                    </div>

                    <div className="sm:col-span-3 flex justify-end">
                        <button
                            onClick={() => {
                                setRole("All roles");
                                setStatus("All statuses");
                                setVerification("All users");
                            }}
                            className="text-[11px] font-bold text-auth-primary hover:text-auth-primary-hover hover:underline transition-colors mt-2"
                        >
                            Clear filter configurations
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}