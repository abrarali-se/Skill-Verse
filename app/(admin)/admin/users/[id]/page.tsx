import type { Metadata } from "next";

import { UserDetailView } from "@/app/(admin)/_components/views/user-detail-view";

export const metadata: Metadata = { title: "User details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <UserDetailView userId={id} />;
}
