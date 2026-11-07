import { NextResponse } from "next/server";
import * as z from "zod";

import { MESSAGE_PAGE_SIZE, type ConversationDetail } from "@/lib/chat";
import { conversationFor, markReceipts, MESSAGE_COLUMNS, summarizeConversations, toChatMessage, type MessageRow } from "@/lib/chat-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/user-auth";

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

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as MessageRow[];
    // Opening a conversation means its messages reached this person.
    await markReceipts(service, [conversation.id], user.id, false);

    const [summary] = await summarizeConversations(service, [conversation], user.id);
    if (!summary) return NextResponse.json(NOT_FOUND, { status: 404 });

    return NextResponse.json(
      {
        ...summary,
        messages: rows.slice(0, MESSAGE_PAGE_SIZE).reverse().map((row) => toChatMessage(row, user.id)),
        hasMore: rows.length > MESSAGE_PAGE_SIZE,
      } satisfies ConversationDetail,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load conversation.", error);
    return NextResponse.json({ error: "Unable to load this conversation." }, { status: 500 });
  }
}
