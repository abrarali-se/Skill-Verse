"use client";

import { SVGProps } from "react";

export type AdminIconName =
    | "audit"
    | "bell"
    | "check"
    | "chevron"
    | "close"
    | "copy"
    | "eye"
    | "filter"
    | "logout"
    | "menu"
    | "more"
    | "refresh"
    | "search"
    | "shield"
    | "users"
    | "verification"
    | "warning";

interface AdminIconProps extends SVGProps<SVGSVGElement> {
    name: AdminIconName;
    size?: number;
}

export function AdminIcon({ name, size = 19, className, ...props }: AdminIconProps) {
    const paths: Record<AdminIconName, React.ReactNode> = {
        audit: (
            <>
                <path d="M9 5h10M9 10h10M9 15h6" />
                <path d="M4 5h.01M4 10h.01M4 15h.01" />
            </>
        ),
        bell: (
            <>
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
            </>
        ),
        check: <path d="m5 12 4 4L19 6" />,
        chevron: <path d="m9 18 6-6-6-6" />,
        close: <path d="M6 6l12 12M18 6 6 18" />,
        copy: (
            <>
                <rect x="9" y="9" width="11" height="11" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </>
        ),
        eye: (
            <>
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
            </>
        ),
        filter: <path d="M4 5h16M7 12h10M10 19h4" />,
        logout: (
            <>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <path d="m16 17 5-5-5-5M21 12H9" />
            </>
        ),
        menu: <path d="M4 7h16M4 12h16M4 17h16" />,
        more: (
            <>
                <circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" />
                <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
                <circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" />
            </>
        ),
        refresh: (
            <>
                <path d="M21 12a9 9 0 1 1-3.1-6.8" />
                <path d="M21 3v6h-6" />
            </>
        ),
        search: (
            <>
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-4-4" />
            </>
        ),
        shield: (
            <>
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                <path d="m9 12 2 2 4-4" />
            </>
        ),
        users: (
            <>
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
            </>
        ),
        verification: (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="m8.5 12 2.2 2.2 4.8-4.8" />
            </>
        ),
        warning: (
            <>
                <path d="m12 3 9 17H3L12 3Z" />
                <path d="M12 9v4M12 16h.01" />
            </>
        ),
    };

    return (
        <svg
            aria-hidden="true"
            fill="none"
            height={size}
            viewBox="0 0 24 24"
            width={size}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            className={className}
            {...props}
        >
            {paths[name]}
        </svg>
    );
}