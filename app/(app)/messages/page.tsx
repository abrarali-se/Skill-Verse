import { MessagesView } from "@/app/(app)/_components/messages/messages-view";

export const metadata = { title: "Messages" };

export default async function Page({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams;

  return <MessagesView initialRoomId={room} />;
}
