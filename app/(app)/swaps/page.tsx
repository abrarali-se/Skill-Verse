import { SwapsView } from "@/app/(app)/_components/views/swaps-view";

export const metadata = { title: "Swap requests" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;

  return <SwapsView initialTab={tab} />;
}
