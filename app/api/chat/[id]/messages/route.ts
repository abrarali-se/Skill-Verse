import { after, NextResponse } from "next/server";
import * as z from "zod";

import { allowInMemory } from "@/lib/auth-rate-limit";
import { CHAT_STATE_TEXT, MAX_MESSAGE_LENGTH, toChatMessage, UPLOAD_URL, type MessageRow } from "@/lib/chat";
import { MESSAGE_COLUMNS } from "@/lib/chat-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/user-auth";

const MESSAGES_PER_MINUTE = 40;

const bodySchema = z
  .object({
    // Made by the sender's browser, so the message keeps one id from the moment it's typed.
    id: z.uuid(),
    type: z.enum(["text", "code", "image"]),
    content: z.string().max(MAX_MESSAGE_LENGTH).default(""),
    mediaUrl: z.string().url().regex(UPLOAD_URL).optional(),
  })
  .refine((body) => (body.type === "image" ? Boolean(body.mediaUrl) : body.content.trim().length > 0), { message: "The message is empty." });

/**
 * Sends a message. Only the two people in an open swap can send.
 * Everything that isn't needed for the answer runs after the reply.
 */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const [user, params, raw] = await Promise.all([requireUser(), context.params, request.json().catch(() => null)]);
  if (user instanceof NextResponse) return user;

  const conversationId = z.uuid().safeParse(params.id);
  if (!conversationId.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(raw);
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "The message isn't valid." }, { status: 400 });

  // A quick in-memory limit keeps a database write off every message.
  if (!allowInMemory(`chat:${user.id}`, MESSAGES_PER_MINUTE, 60)) {
    return NextResponse.json({ error: "You're sending messages too quickly. Please wait a moment." }, { status: 429 });
  }

  const service = createAdminClient();
  const { data: conversation } = await service
    .from("chat_conversations")
    .select("id, user_a_id, user_b_id, locked_at, swap_requests(status)")
    .eq("id", conversationId.data)
    .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`)
    .maybeSingle();

  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const other = conversation.user_a_id === user.id ? conversation.user_b_id : conversation.user_a_id;
  const swap = conversation.swap_requests as unknown as { status: string } | null;
  const { data: blocks } = await service
    .from("blocks")
    .select("blocker_id")
    .or(`and(blocker_id.eq.${user.id},blocked_user_id.eq.${other}),and(blocker_id.eq.${other},blocked_user_id.eq.${user.id})`)
    .limit(2);

  const state = blocks?.some((row) => row.blocker_id === user.id) ? "blocked_by_you"
    : blocks?.length ? "blocked_you"
      : conversation.locked_at ? "locked"
        : swap?.status !== "accepted" ? "ended"
          : null;
  if (state) return NextResponse.json({ error: CHAT_STATE_TEXT[state] }, { status: 403 });

  const { data, error } = await service
    .from("chat_messages")
    .insert({
      id: body.data.id,
      conversation_id: conversation.id,
      sender_id: user.id,
      message_type: body.data.type,
      content: body.data.type === "code" ? body.data.content : body.data.content.trim(),
      media_url: body.data.mediaUrl ?? null,
      is_ai: false,
      is_flagged: false,
    })
    .select(MESSAGE_COLUMNS)
    .single();

  if (error) {
    // A retry of a message that already reached the server.
    if (error.code === "23505") {
      const { data: existing } = await service.from("chat_messages").select(MESSAGE_COLUMNS).eq("id", body.data.id).eq("sender_id", user.id).maybeSingle();
      if (existing) return NextResponse.json(toChatMessage(existing as MessageRow, user.id));
    }

    console.error("Failed to send message.", error);
    return NextResponse.json({ error: "Your message couldn't be sent." }, { status: 500 });
  }

  const row = data as MessageRow;
  after(async () => {
    await service.from("chat_conversations").update({ last_message_at: row.created_at }).eq("id", conversation.id);
  });

  return NextResponse.json(toChatMessage(row, user.id), { status: 201 });
}
