import type { Metadata } from "next";

import { ActivityLogsView } from "@/app/(admin)/_components/views/sample-views";

export const metadata: Metadata = { title: "Activity logs" };

export default function Page() {
  return <ActivityLogsView />;
}
