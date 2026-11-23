import { after, NextResponse } from "next/server";
import * as z from "zod";

import { mailSwapAccepted } from "@/modules/peer-to-peer/server/swap-mail";
import { notify, type NotificationType } from "@/shared/notifications/notify";
import { SWAP_COLUMNS, type SwapRow } from "@/modules/peer-to-peer/server/swap-requests";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SwapStatus } from "@/modules/peer-to-peer/lib/swaps";
import { requireUser } from "@/shared/auth/user-auth";

const bodySchema = z.object({
  action: z.enum(["accept", "reject", "ignore", "cancel"]),
  reason: z.string().trim().max(500).optional(),
});

const NOT_FOUND = { error: "This request wasn't found." };

/** Which statuses each action can start from, and who may take it. */
const RULES = {
  accept: { from: ["pending", "ignored"], to: "accepted", who: "receiver" },
  reject: { from: ["pending", "ignored"], to: "rejected", who: "receiver" },
  ignore: { from: ["pending"], to: "ignored", who: "receiver" },
  cancel: { from: ["pending", "ignored", "accepted"], to: "cancelled", who: "either" },
} as const satisfies Record<string, { from: SwapStatus[]; to: SwapStatus; who: "receiver" | "either" }>;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That action isn't valid." }, { status: 400 });

  const service = createAdminClient();
  const { data: found } = await service.from("swap_requests").select(SWAP_COLUMNS).eq("id", parsed.data).maybeSingle();
  const swap = found as SwapRow | null;

  if (!swap || (swap.sender_id !== user.id && swap.receiver_id !== user.id)) return NextResponse.json(NOT_FOUND, { status: 404 });

  const { action, reason } = body.data;
  const rule = RULES[action];
  const isReceiver = swap.receiver_id === user.id;

  if (rule.who === "receiver" && !isReceiver) return NextResponse.json({ error: "Only the person who received this request can do that." }, { status: 403 });
  if (!(rule.from as readonly string[]).includes(swap.status)) {
    return NextResponse.json({ error: "This request has already changed. Refresh to see where it stands." }, { status: 409 });
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await service
    .from("swap_requests")
    .update({
      status: rule.to,
      updated_at: now,
      ...(action !== "cancel" && { responded_at: now }),
      ...(action === "cancel" && { cancel_reason: reason || null, cancelled_by: user.id, cancelled_at: now }),
    })
    .eq("id", swap.id)
    // Only changes it if nobody else changed it first.
    .eq("status", swap.status)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to update swap request.", error);
    return NextResponse.json({ error: "Unable to update this request." }, { status: 500 });
  }

  if (!updated) return NextResponse.json({ error: "This request has already changed. Refresh to see where it stands." }, { status: 409 });

  // Accepting unlocks the chat for these two people.
  let chatId: string | null = null;
  if (action === "accept") {
    const { data: existing } = await service
      .from("chat_conversations")
      .select("id")
      .or(`and(user_a_id.eq.${swap.sender_id},user_b_id.eq.${swap.receiver_id}),and(user_a_id.eq.${swap.receiver_id},user_b_id.eq.${swap.sender_id})`)
      .limit(1);

    const { data: chat, error: chatError } = existing?.length
      ? await service.from("chat_conversations").update({ swap_request_id: swap.id }).eq("id", existing[0].id).select("id").maybeSingle()
      : await service.from("chat_conversations").insert({ user_a_id: swap.sender_id, user_b_id: swap.receiver_id, swap_request_id: swap.id }).select("id").maybeSingle();
    if (chatError) console.error("Failed to open chat for swap.", chatError);
    chatId = (chat?.id as string | undefined) ?? null;
    after(() => mailSwapAccepted(swap.sender_id, swap.receiver_id, chatId));
  }

  const { data: actor } = await service.from("profiles").select("display_name, full_name").eq("id", user.id).maybeSingle();
  const name = actor?.display_name || actor?.full_name || "Your swap partner";
  const otherId = isReceiver ? swap.sender_id : swap.receiver_id;
  const messages: Partial<Record<typeof action, { type: NotificationType; title: string; body: string; link: string }>> = {
    accept: { type: "swap_accepted", title: "Swap accepted", body: `${name} accepted your swap request. You can chat now.`, link: "/messages" },
    reject: { type: "swap_rejected", title: "Swap request declined", body: `${name} declined your swap request.`, link: "/swaps?tab=history" },
    cancel: {
      type: "swap_cancelled",
      title: swap.status === "accepted" ? "Swap cancelled" : "Swap request withdrawn",
      body: `${name} ${swap.status === "accepted" ? "cancelled your swap" : "withdrew their request"}${reason ? `: "${reason}"` : "."}`,
      link: "/swaps?tab=history",
    },
  };

  const message = messages[action];
  // A withdrawn request that was ignored doesn't need to reach the person who ignored it.
  if (message && !(action === "cancel" && swap.status === "ignored")) await notify([{ userId: otherId, ...message }]);

  return NextResponse.json({ success: true });
}
