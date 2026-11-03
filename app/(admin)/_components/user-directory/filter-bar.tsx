"use client";

import { useState } from "react";
import { usePresence } from "@/components/shared/motion";
import { AdminIcon } from "../admin-icon";

export interface DirectoryFilters {
    role: string;
    verification: string;
    trust: string;
    joined: string;
}

export const DEFAULT_FILTERS: DirectoryFilters = {
    role: "All roles",
    verification: "All users",
    trust: "Any score",
    joined: "Any time",
};

interface FilterBarProps {
    search: string;
    setSearch: (value: string) => void;
    filters: DirectoryFilters;
    setFilters: (filters: DirectoryFilters) => void;
}

const FIELDS: { key: keyof DirectoryFilters; label: string; options: string[] }[] = [
    { key: "role", label: "Role", options: ["All roles", "User", "Admin"] },
    { key: "verification", label: "Verification", options: ["All users", "Email verified", "Not verified"] },
    { key: "trust", label: "Trust score", options: ["Any score", "80 to 100", "60 to 79", "Below 60"] },
    { key: "joined", label: "Joined", options: ["Any time", "Last 7 days", "Last 30 days", "This year"] },
];

export function FilterBar({ search, setSearch, filters, setFilters }: FilterBarProps) {
    const [open, setOpen] = useState(false);
    const tray = usePresence(open, 140);
    const activeCount = FIELDS.filter(({ key }) => filters[key] !== DEFAULT_FILTERS[key]).length;

    return (
        <div className="ad-filters">
            <div className="ad-filters-row">
                <label className="ad-search">
                    <AdminIcon name="search" size={16} />
                    <input
                        type="search"
                        aria-label="Search users"
                        placeholder="Search by name, email or ID"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </label>
                <button className={`ad-btn ${open ? "is-active" : ""}`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
                    <AdminIcon name="filter" size={15} />
                    Filters
                    {activeCount > 0 && <b className="ad-count">{activeCount}</b>}
                </button>
            </div>

            {tray.mounted && (
                <div className="ad-filter-tray sv-sheet" data-state={tray.status}>
                    {FIELDS.map(({ key, label, options }) => (
                        <label key={key}>
                            <span>{label}</span>
                            <select value={filters[key]} onChange={(event) => setFilters({ ...filters, [key]: event.target.value })}>
                                {options.map((option) => <option key={option}>{option}</option>)}
                            </select>
                        </label>
                    ))}
                    <button className="ad-btn ad-btn-quiet" disabled={activeCount === 0} onClick={() => setFilters(DEFAULT_FILTERS)}>
                        Clear filters
                    </button>
                </div>
            )}
        </div>
    );
}
