import type { Metadata } from "next";

import { OverviewView } from "@/app/(admin)/_components/views/overview-view";

export const metadata: Metadata = { title: { absolute: "Overview | Skill-Verse Admin" } };

export default function Page() {
  return <OverviewView />;
}
