import { ProfileView } from "@/app/(app)/_components/views/profile-view";

export const metadata = { title: "Member profile" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <ProfileView personId={id} />;
}
