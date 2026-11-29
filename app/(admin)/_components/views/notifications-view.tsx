"use client";

import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { NotificationItem, useNotifications } from "../shell/notifications";
import { Card, EmptyState, ErrorNote, PageHeader, RowsSkeleton, SegmentedTabs } from "@/components/app-ui/primitives";

const TABS = ["All", "Unread", "Report", "Security", "Signup", "Admin"] as const;
type Tab = (typeof TABS)[number];

export function NotificationsView() {
  const { items, error, isRead, loading, unreadCount, markAllRead } = useNotifications();
  const [tab, setTab] = useState<Tab>("All");

  const rows = (items ?? []).filter((item) => (tab === "All" ? true : tab === "Unread" ? !isRead(item.id) : item.kind === tab));

  return (
    <>
      <PageHeader
        actions={
          <Button disabled={unreadCount === 0} onClick={markAllRead} type="button" variant="outline">
            <CheckCheck size={16} /> Mark all as read
          </Button>
        }
        description={loading && !items ? "Loading notifications." : error && !items ? "Notifications couldn't be loaded." : unreadCount ? `${unreadCount} unread.` : "You're all caught up."}
        title="Notifications"
      />
      <div className="mb-4">
        <SegmentedTabs id="notifications" label="Notification type" onChange={setTab} tabs={TABS} value={tab} />
      </div>

      <Card>
        {error && <ErrorNote message={error} />}
        {loading && !items && <RowsSkeleton label="Loading notifications" />}
        {items && rows.length === 0 && <EmptyState icon={Bell} text="Nothing in this view right now." title="No notifications" />}

        <ul className="divide-y divide-(--line)">
          {rows.map((item) => (
            <li key={item.id}>
              <NotificationItem item={item} />
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
