import type { Metadata } from "next";

import { AccountView } from "@/app/(admin)/_components/views/account-view";

export const metadata: Metadata = { title: "My account" };

export default function Page() {
  return <AccountView />;
}
