import type { Metadata } from "next";

import { AuditView } from "@/app/(admin)/_components/views/audit-view";

export const metadata: Metadata = { title: "Audit log" };

export default function Page() {
  return <AuditView />;
}
