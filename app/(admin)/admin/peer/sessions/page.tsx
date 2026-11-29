import type { Metadata } from "next";

import { SwapSessionsView } from "@/app/(admin)/_components/views/sample-views";

export const metadata: Metadata = { title: "Swap sessions" };

export default function Page() {
  return <SwapSessionsView />;
}
