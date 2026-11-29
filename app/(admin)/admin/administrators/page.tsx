import type { Metadata } from "next";

import { AdministratorsView } from "@/app/(admin)/_components/views/administrators-view";

export const metadata: Metadata = { title: "Admins and access" };

export default function Page() {
  return <AdministratorsView />;
}
