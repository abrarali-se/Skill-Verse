import { NextResponse } from "next/server";
import * as z from "zod";

import { allowAuthRequest } from "@/lib/auth-rate-limit";
import { CHAT_STATE_TEXT, MAX_MESSAGE_LENGTH, UPLOAD_URL } from "@/lib/chat";
import { chatStates, conversationFor, MESSAGE_COLUMNS, otherParty, toChatMessage, type MessageRow } from "@/lib/chat-server";
import { notify } from "@/lib/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/user-auth";

const MESSAGES_PER_MINUTE = 30;

const bodySchema = z
  .object({
    type: z.enum(["text", "code", "image"]),
    content: z.string().max(MAX_MESSAGE_LENGTH).default(""),
    mediaUrl: z.string().url().regex(UPLOAD_URL).optional(),
  })
  .refine((body) => (body.type === "image" ? Boolean(body.mediaUrl) : body.content.trim().length > 0), { message: "The message is empty." });

/** Sends a message. Only the two people in an open swap can send. */
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: body.error.issues[0]?.message ?? "The message isn't valid." }, { status: 400 });

  if (!(await allowAuthRequest(`chat:${user.id}`, MESSAGES_PER_MINUTE, 60))) {
    return NextResponse.json({ error: "You're sending messages too quickly. Please wait a moment." }, { status: 429 });
  }

  const service = createAdminClient();
  const conversation = await conversationFor(service, parsed.data, user.id);
  if (!conversation) return NextResponse.json({ error: "This conversation wasn't found." }, { status: 404 });

  const state = (await chatStates(service, [conversation], user.id)).get(conversation.id) ?? "ended";
  if (state !== "open") return NextResponse.json({ error: CHAT_STATE_TEXT[state] }, { status: 403 });

  const now = new Date().toISOString();
  const { data, error } = await service
    .from("chat_messages")
    .insert({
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
    console.error("Failed to send message.", error);
    return NextResponse.json({ error: "Your message couldn't be sent." }, { status: 500 });
  }

  await service.from("chat_conversations").update({ last_message_at: now }).eq("id", conversation.id);

  // One unread notification per conversation is enough. It clears when they open the chat.
  const recipient = otherParty(conversation, user.id);
  const link = `/messages?room=${conversation.id}`;
  const { count } = await service.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", recipient).eq("type", "chat_message").eq("link", link).eq("is_read", false);

  if (!count) {
    const { data: sender } = await service.from("profiles").select("display_name, full_name").eq("id", user.id).maybeSingle();
    await notify([{ userId: recipient, type: "chat_message", title: `New message from ${sender?.display_name || sender?.full_name || "your swap partner"}`, body: "Open the chat to reply.", link }]);
  }

  return NextResponse.json(toChatMessage(data as MessageRow, user.id), { status: 201 });
}
