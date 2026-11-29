import type { Metadata } from "next";

import { ChatsAdminView } from "@/app/(admin)/_components/views/chats-admin-view";

export const metadata: Metadata = { title: "Conversations" };

export default function Page() {
  return <ChatsAdminView />;
}
