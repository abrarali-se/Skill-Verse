import type { Metadata } from "next";

import { ReportsView } from "@/app/(admin)/_components/views/reports-view";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportsView />;
}
