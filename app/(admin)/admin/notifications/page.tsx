import type { Metadata } from "next";

import { NotificationsView } from "@/app/(admin)/_components/views/notifications-view";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsView />;
}
