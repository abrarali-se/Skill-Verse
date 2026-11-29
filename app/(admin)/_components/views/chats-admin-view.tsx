"use client";

import { ArrowLeftRight, Flag, Lock, MessagesSquare, Search, ShieldCheck, Unlock } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/lib/admin-api";
import type { AdminConversation } from "@/lib/admin-moderation";
import { hasAccess } from "@/lib/admin-permissions";
import { useAdmin } from "../shell/admin-context";

const TABS = ["All", "Active", "Paused", "Reported"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATE: Record<Tab, "all" | "active" | "paused" | "reported"> = {
  All: "all",
  Active: "active",
  Paused: "paused",
  Reported: "reported",
};

const STATE_BADGES = {
  active: { tone: "success", label: "Active swap" },
  ended: { tone: "neutral", label: "Swap ended" },
  paused: { tone: "danger", label: "Paused" },
} as const;

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "Member";
}

function safeFormatDateTime(value: string) {
  return Number.isNaN(Date.parse(value)) ? "Unknown date" : formatDateTime(value);
}

export function ChatsAdminView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const load = useCallback(() => adminFetch<AdminConversation[]>(`/api/admin/chats?state=${TAB_STATE[tab]}`), [tab]);
  const { data, error, loading, reload } = useAdminData(load, `/api/admin/chats?state=${TAB_STATE[tab]}`);

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data ?? []).filter((row) => !search || row.people.map((person) => `${person.name} ${person.username}`).join(" ").toLowerCase().includes(search));
  }, [data, query]);

  function ask(row: AdminConversation) {
    const locking = row.state !== "paused";
    const names = `${row.people[0].name} and ${row.people[1].name}`;

    setConfirm({
      title: locking ? "Pause this chat?" : "Resume this chat?",
      description: locking
        ? `${names} won't be able to send messages until you resume it. Both are told, with your reason.`
        : `${names} will be able to message each other again. Both are told.`,
      confirmLabel: locking ? "Pause chat" : "Resume chat",
      danger: locking,
      reason: locking ? "required" : "optional",
      onConfirm: async (reason) => {
        try {
          const result = await adminFetch<{ warning?: string }>(`/api/admin/chats/${row.id}`, { method: "PATCH", body: { action: locking ? "lock" : "unlock", reason: reason || undefined } });
          setNotice({ tone: "success", message: `The chat was ${locking ? "paused" : "resumed"}.${result.warning ? ` ${result.warning}` : ""}` });
        } catch (actionError) {
          setNotice({ tone: "error", message: actionError instanceof Error ? actionError.message : "That didn't work." });
        }
        await reload();
      },
    });
  }

  return (
    <>
      <PageHeader description="Who is talking, about which swap, and how active it is. Message text stays private." title="Conversations" />

      <p className="mb-4 flex items-start gap-2 rounded-lg border border-(--info-line) bg-(--info-soft) px-3 py-2.5 text-[13px] text-(--info)">
        <ShieldCheck className="mt-0.5 shrink-0" size={15} />
        Admins can read a chat only from a report about it, and every time it&apos;s opened is written to the audit log.
      </p>

      {notice && <div className="mb-4"><AuthAlert message={notice.message} tone={notice.tone} /></div>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="admin-chats" label="Conversation state" onChange={setTab} tabs={TABS} value={tab} />
        <span className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
          <Input aria-label="Search conversations" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Member name" type="search" value={query} />
        </span>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading conversations" rows={6} />}
        {data && rows.length === 0 && <EmptyState icon={MessagesSquare} text="Nothing matches this view." title="No conversations" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => {
            const badge = STATE_BADGES[row.state];

            return (
              <li className="flex flex-wrap items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-(--surface-2)" key={row.id}>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="flex flex-wrap items-center gap-2 text-sm">
                    <Link className="font-bold hover:underline" href={`/admin/users/${row.people[0].id}`}>{row.people[0].name}</Link>
                    <ArrowLeftRight className="text-(--text-subtle)" size={13} />
                    <Link className="font-bold hover:underline" href={`/admin/users/${row.people[1].id}`}>{row.people[1].name}</Link>
                    <Badge tone={badge.tone}>{row.state === "paused" ? <Lock size={11} /> : null}{badge.label}</Badge>
                    {row.openReports > 0 && (
                      <Link href="/admin/safety/reports"><Badge tone="danger"><Flag size={11} /> {row.openReports} open report{row.openReports === 1 ? "" : "s"}</Badge></Link>
                    )}
                  </span>
                  {row.teaches[0] && row.teaches[1] && (
                    <small className="text-[12.5px] text-(--text-muted)">{firstName(row.people[0].name)} teaches {row.teaches[0]} · {firstName(row.people[1].name)} teaches {row.teaches[1]}</small>
                  )}
                  <small className="text-[12.5px] text-(--text-subtle)">
                    {row.messageCount} message{row.messageCount === 1 ? "" : "s"} · {row.lastMessageAt ? `last ${safeFormatDateTime(row.lastMessageAt)}` : "no messages yet"} · opened {safeFormatDateTime(row.createdAt)}
                  </small>
                  {row.lockReason && <small className="text-[12.5px] text-(--danger)">Paused: {row.lockReason}</small>}
                </span>
                {canEdit && (
                  <Button onClick={() => ask(row)} size="sm" type="button" variant="outline">
                    {row.state === "paused" ? <><Unlock size={14} /> Resume</> : <><Lock size={14} /> Pause</>}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <ConfirmDialog onClose={() => setConfirm(null)} request={confirm} />
    </>
  );
}
