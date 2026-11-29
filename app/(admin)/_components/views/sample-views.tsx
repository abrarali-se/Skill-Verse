"use client";

import { Activity, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { useAdminData } from "@/lib/admin-api";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SampleNote } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { fetchAllActivity, SAMPLE_REQUESTS, SAMPLE_SESSIONS, type ActivityRow } from "../sample-data";

const CATEGORY_TONES = { Security: "warning", Skills: "primary", Swaps: "info", Account: "neutral" } as const;
const ACTIVITY_CATEGORIES = ["All", "Account", "Skills", "Swaps", "Security"] as const satisfies readonly ("All" | ActivityRow["category"])[];
type ActivityCategoryFilter = (typeof ACTIVITY_CATEGORIES)[number];

function isActivityCategory(value: string): value is ActivityCategoryFilter {
  return ACTIVITY_CATEGORIES.some((option) => option === value);
}

export function ActivityLogsView() {
  const { data, error, loading } = useAdminData(fetchAllActivity);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ActivityCategoryFilter>("All");

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();

    return (data ?? []).filter(
      (row) =>
        (category === "All" || row.category === category) &&
        (!search || `${row.user} ${row.email} ${row.event} ${row.detail}`.toLowerCase().includes(search)),
    );
  }, [data, query, category]);

  return (
    <>
      <PageHeader description="What users are doing across Skill-Verse." title="Activity logs" />
      <Card>
        <div className="grid gap-3 border-b border-(--line) p-4 sm:grid-cols-[minmax(0,1fr)_11rem] sm:items-end">
          <label className="grid gap-1 text-[12.5px] font-semibold text-(--text-muted)">
            Search
            <span className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
              <Input className="h-10 pl-9 font-normal" onChange={(event) => setQuery(event.target.value)} placeholder="User, email or event" type="search" value={query} />
            </span>
          </label>
          <Select
            label="Category"
            onChange={(value) => {
              if (isActivityCategory(value)) setCategory(value);
            }}
            options={ACTIVITY_CATEGORIES}
            value={category}
          />
        </div>

        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading activity" />}
        {data && rows.length === 0 && <EmptyState icon={Activity} text="Try a different search or category." title="No activity found" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => (
            <li className="grid gap-x-4 gap-y-1 px-5 py-3 transition-colors duration-150 hover:bg-(--surface-2) sm:grid-cols-[minmax(0,1fr)_auto]" key={row.id}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold">{row.event}</strong>
                  <Badge tone={CATEGORY_TONES[row.category]}>{row.category}</Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-(--text-muted)">{row.detail}</p>
                <p className="mt-0.5 truncate text-[13px] text-(--text-subtle)">
                  {row.user} · {row.email}
                </p>
              </div>
              <small className="text-xs text-(--text-subtle)">{safeFormatDateTime(row.createdAt)}</small>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

function safeFormatDateTime(value: string) {
  return Number.isNaN(Date.parse(value)) ? "Unknown date" : formatDateTime(value);
}

const REQUEST_TONES = { Open: "warning", "In progress": "info", Closed: "neutral" } as const;

export function RequestsView() {
  return (
    <>
      <PageHeader description="Support questions, recovery requests and reports from users." title="Requests" />
      <SampleNote />
      <Card>
        <ul className="divide-y divide-(--line)">
          {SAMPLE_REQUESTS.map((row) => (
            <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-4 transition-colors duration-150 hover:bg-(--surface-2)" key={row.id}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold">{row.type}</strong>
                  <Badge tone={REQUEST_TONES[row.status]}>{row.status}</Badge>
                </div>
                <p className="mt-0.5 text-[13.5px] text-(--text-muted)">{row.summary}</p>
                <p className="mt-0.5 text-[13px] text-(--text-subtle)">{row.user}</p>
              </div>
              <small className="text-xs text-(--text-subtle)">{formatDateTime(row.createdAt)}</small>
            </li>
          ))}
        </ul>
      </Card>
      <p className="mt-3 text-[13px] text-(--text-muted)">
        Reports will link to the people involved in{" "}
        <Link className="font-semibold text-(--primary-text) hover:underline" href="/admin/users">
          Users
        </Link>
        .
      </p>
    </>
  );
}

const SESSION_TONES = { Scheduled: "info", Completed: "success", Cancelled: "neutral" } as const;

export function SwapSessionsView() {
  const load = useCallback(async () => SAMPLE_SESSIONS, []);
  const { data } = useAdminData(load);

  return (
    <>
      <PageHeader description="Scheduled, completed and cancelled sessions between users." title="Swap sessions" />
      <SampleNote />
      <Card>
        <ul className="divide-y divide-(--line)">
          {(data ?? []).map((row) => (
            <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-4 transition-colors duration-150 hover:bg-(--surface-2)" key={row.id}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold">{row.skills}</strong>
                  <Badge tone={SESSION_TONES[row.status]}>{row.status}</Badge>
                </div>
                <p className="mt-0.5 text-[13px] text-(--text-muted)">{row.partners}</p>
              </div>
              <small className="text-xs text-(--text-subtle)">{formatDateTime(row.scheduledFor)}</small>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
