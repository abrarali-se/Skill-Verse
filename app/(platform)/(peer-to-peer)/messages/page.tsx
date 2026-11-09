import { MessagesView } from "@/modules/peer-to-peer/components/swap-room/messages-view";

export const metadata = { title: "Messages" };

export default async function Page({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  const { room } = await searchParams;

  return <MessagesView initialRoomId={room} />;
}
