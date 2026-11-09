import { ProfileView } from "@/modules/peer-to-peer/components/people/profile-view";

export const metadata = { title: "Member profile" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <ProfileView personId={id} />;
}
