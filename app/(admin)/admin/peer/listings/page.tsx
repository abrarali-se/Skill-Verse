import type { Metadata } from "next";

import { ListingsView } from "@/app/(admin)/_components/views/listings-view";

export const metadata: Metadata = { title: "Skill listings" };

export default function Page() {
  return <ListingsView />;
}
