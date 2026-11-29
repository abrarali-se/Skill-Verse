import type { Metadata } from "next";

import { RequestsView } from "@/app/(admin)/_components/views/sample-views";

export const metadata: Metadata = { title: "Requests" };

export default function Page() {
  return <RequestsView />;
}
