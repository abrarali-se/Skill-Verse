import { ExploreView } from "@/app/(app)/_components/views/explore-view";

export const metadata = { title: "Explore" };

export default async function Page({ searchParams }: { searchParams: Promise<{ person?: string }> }) {
  const { person } = await searchParams;

  return <ExploreView initialPersonId={person} />;
}
