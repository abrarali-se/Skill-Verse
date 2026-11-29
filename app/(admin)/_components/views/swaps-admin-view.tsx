"use client";

import { ArrowLeftRight, Search, XCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";

import { ConfirmDialog, type ConfirmRequest } from "@/components/app-ui/confirm-dialog";
import { Badge, Card, EmptyState, ErrorNote, formatDateTime, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";
import { AuthAlert } from "@/components/shared/auth-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminFetch, useAdminData } from "@/lib/admin-api";
import { hasAccess } from "@/lib/admin-permissions";
import type { SwapStatus } from "@/lib/swaps";
import type { AdminSwap } from "@/app/api/admin/swaps/route";
import { useAdmin } from "../shell/admin-context";

const TABS = ["All", "Waiting", "Active", "Closed"] as const;
type Tab = (typeof TABS)[number];
const TAB_STATUS: Record<Tab, "all" | "pending" | "accepted" | "closed"> = {
  All: "all",
  Waiting: "pending",
  Active: "accepted",
  Closed: "closed",
};
const STATUS: Record<SwapStatus, { label: string; tone: "warning" | "success" | "danger" | "neutral" }> = {
  pending: { label: "Waiting", tone: "warning" },
  ignored: { label: "Ignored by receiver", tone: "neutral" },
  accepted: { label: "Active", tone: "success" },
  rejected: { label: "Declined", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

function safeFormatDateTime(value: string) {
  return Number.isNaN(Date.parse(value)) ? "Unknown date" : formatDateTime(value);
}

function firstName(value: string) {
  return value.trim().split(/\s+/)[0] || "Member";
}

export function SwapsAdminView() {
  const admin = useAdmin();
  const canEdit = hasAccess(admin.access, "editor");
  const [tab, setTab] = useState<Tab>("All");
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  const load = useCallback(() => adminFetch<AdminSwap[]>(`/api/admin/swaps?status=${TAB_STATUS[tab]}`), [tab]);
  const { data, error, loading, reload } = useAdminData(load, `/api/admin/swaps?status=${TAB_STATUS[tab]}`);

  const rows = useMemo(() => {
    const search = query.trim().toLowerCase();
    return (data ?? []).filter((row) => !search || `${row.sender.name} ${row.receiver.name} ${row.senderTeaches} ${row.receiverTeaches}`.toLowerCase().includes(search));
  }, [data, query]);

  function askCancel(row: AdminSwap) {
    setConfirm({
      title: "Cancel this swap?",
      description: `${row.sender.name} and ${row.receiver.name} will both be told, with your reason.`,
      confirmLabel: "Cancel swap",
      danger: true,
      reason: "required",
      onConfirm: async (reason) => {
        try {
          const result = await adminFetch<{ warning?: string }>(`/api/admin/swaps/${row.id}`, { method: "PATCH", body: { action: "cancel", reason } });
          setNotice({ tone: "success", message: `The swap was cancelled.${result.warning ? ` ${result.warning}` : ""}` });
        } catch (actionError) {
          setNotice({ tone: "error", message: actionError instanceof Error ? actionError.message : "That didn't work." });
        }
        await reload();
      },
    });
  }

  return (
    <>
      <PageHeader description="Swap requests between members, and the swaps in progress." title="Swap requests" />

      {notice && <div className="mb-4"><AuthAlert message={notice.message} tone={notice.tone} /></div>}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs id="admin-swaps" label="Swap status" onChange={setTab} tabs={TABS} value={tab} />
        <span className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-(--text-subtle)" size={15} />
          <Input aria-label="Search swaps" className="h-10 pl-9" onChange={(event) => setQuery(event.target.value)} placeholder="Member or skill" type="search" value={query} />
        </span>
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !data && <RowsSkeleton label="Loading swaps" rows={6} />}
        {data && rows.length === 0 && <EmptyState icon={ArrowLeftRight} text="Nothing matches this view." title="No swaps" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((row) => {
            const open = row.status === "pending" || row.status === "ignored" || row.status === "accepted";

            return (
              <li className="grid gap-2 px-4 py-3.5 transition-colors duration-150 hover:bg-(--surface-2) sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={row.id}>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Link className="font-bold hover:underline" href={`/admin/users/${row.sender.id}`}>{row.sender.name}</Link>
                    <ArrowLeftRight className="text-(--text-subtle)" size={14} />
                    <Link className="font-bold hover:underline" href={`/admin/users/${row.receiver.id}`}>{row.receiver.name}</Link>
                    <Badge tone={STATUS[row.status].tone}>{STATUS[row.status].label}</Badge>
                  </div>
                  <p className="mt-0.5 text-[13px] text-(--text-muted)">
                    {firstName(row.sender.name)} teaches <strong className="font-semibold text-(--text)">{row.senderTeaches}</strong>, {firstName(row.receiver.name)} teaches <strong className="font-semibold text-(--text)">{row.receiverTeaches}</strong>
                  </p>
                  {row.message && <p className="mt-0.5 line-clamp-1 text-[13px] text-(--text-subtle)">&ldquo;{row.message}&rdquo;</p>}
                  {row.cancelReason && <p className="mt-0.5 text-[13px] text-(--text-muted)">Cancelled by {row.cancelledBy ?? "unknown"}: {row.cancelReason}</p>}
                  <small className="text-xs text-(--text-subtle)">Sent {safeFormatDateTime(row.createdAt)}{row.respondedAt && ` · answered ${safeFormatDateTime(row.respondedAt)}`}</small>
                </div>
                {canEdit && open && (
                  <Button className="justify-self-start sm:justify-self-end" onClick={() => askCancel(row)} size="sm" type="button" variant="outline"><XCircle size={14} /> Cancel</Button>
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
