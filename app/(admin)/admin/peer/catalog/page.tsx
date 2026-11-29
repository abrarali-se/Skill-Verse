import type { Metadata } from "next";

import { CatalogView } from "@/app/(admin)/_components/views/catalog-view";

export const metadata: Metadata = { title: "Skill catalog" };

export default function Page() {
  return <CatalogView />;
}
