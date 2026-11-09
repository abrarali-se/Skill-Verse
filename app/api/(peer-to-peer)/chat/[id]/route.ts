import { NextResponse } from "next/server";
import * as z from "zod";

import { MESSAGE_PAGE_SIZE, type ConversationDetail } from "@/shared/chat/chat";
import { conversationFor, hiddenFor, markReceipts, MESSAGE_COLUMNS, pinnedMessages, summarizeConversations, withExtras, type MessageRow } from "@/modules/peer-to-peer/server/conversations";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";

const NOT_FOUND = { error: "This conversation wasn't found." };

/** One conversation with its latest messages. Pass ?before= to load older ones. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json(NOT_FOUND, { status: 404 });

  const before = z.iso.datetime({ offset: true }).safeParse(new URL(request.url).searchParams.get("before"));
  const service = createAdminClient();
  const conversation = await conversationFor(service, parsed.data, user.id);
  if (!conversation) return NextResponse.json(NOT_FOUND, { status: 404 });

  try {
    let query = service.from("chat_messages").select(MESSAGE_COLUMNS).eq("conversation_id", conversation.id).order("created_at", { ascending: false }).limit(MESSAGE_PAGE_SIZE + 1);
    if (before.success) query = query.lt("created_at", before.data);

    // Everything runs side by side. Opening a conversation also means its messages reached this person.
    const [{ data, error }, [summary], pinned] = await Promise.all([
      query,
      summarizeConversations(service, [conversation], user.id),
      // Pins only matter for the first page.
      before.success ? Promise.resolve([]) : pinnedMessages(service, conversation.id, user.id),
      markReceipts(service, [conversation.id], user.id, false),
    ]);
    if (error) throw error;
    if (!summary) return NextResponse.json(NOT_FOUND, { status: 404 });

    const rows = (data ?? []) as MessageRow[];
    const page = rows.slice(0, MESSAGE_PAGE_SIZE);
    const hidden = await hiddenFor(service, user.id, [...page.map((row) => row.id), ...pinned.map((item) => item.id)]);
    const messages = await withExtras(service, page.reverse().filter((row) => !hidden.has(row.id)), user.id);

    return NextResponse.json(
      {
        ...summary,
        messages,
        hasMore: rows.length > MESSAGE_PAGE_SIZE,
        pinned: pinned.filter((item) => !hidden.has(item.id)),
      } satisfies ConversationDetail,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load conversation.", error);
    return NextResponse.json({ error: "Unable to load this conversation." }, { status: 500 });
  }
}
