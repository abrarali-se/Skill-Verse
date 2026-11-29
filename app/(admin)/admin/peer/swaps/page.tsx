import type { Metadata } from "next";

import { SwapsAdminView } from "@/app/(admin)/_components/views/swaps-admin-view";

export const metadata: Metadata = { title: "Swap requests" };

export default function Page() {
  return <SwapsAdminView />;
}
