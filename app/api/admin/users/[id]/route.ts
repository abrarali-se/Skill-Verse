import { NextResponse } from "next/server";
import * as z from "zod";

import { refuseUserAction, requireAdmin } from "@/lib/admin-auth";
import { LOG_WARNING, writeAdminLog } from "@/lib/admin-log";
import { createAdminClient } from "@/lib/supabase/admin";

async function deleteRows(table: string, column: string, ids: string[]) {
    if (!ids.length) return;
    const { error } = await createAdminClient().from(table).delete().in(column, ids);
    if (error) throw error;
}

const bodySchema = z.object({ reason: z.string().trim().min(3).max(500) });

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
    const actor = await requireAdmin("editor");
    if (actor instanceof NextResponse) return actor;

    const { id: rawId } = await context.params;
    const parsedId = z.uuid().safeParse(rawId);
    if (!parsedId.success) return NextResponse.json({ error: "A valid user ID is required." }, { status: 400 });
    const id = parsedId.data;

    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "A reason is required." }, { status: 400 });

    const refusal = await refuseUserAction(actor, id);
    if (refusal) return refusal;

    const serviceClient = createAdminClient();
    const { data: target } = await serviceClient.auth.admin.getUserById(id);

    try {
        const { data: sessions, error: sessionsError } = await serviceClient
            .from("swap_sessions")
            .select("id, request_id")
            .or(`user_a_id.eq.${id},user_b_id.eq.${id}`);
        if (sessionsError) throw sessionsError;

        const sessionIds = sessions.map((session) => session.id);
        const requestIds = sessions.map((session) => session.request_id);
        const { data: conversations, error: conversationsError } = await serviceClient
            .from("chat_conversations")
            .select("id")
            .in("session_id", sessionIds);
        if (conversationsError) throw conversationsError;
        await deleteRows("chat_messages", "conversation_id", conversations.map((conversation) => conversation.id));
        await deleteRows("ratings", "session_id", sessionIds);
        await deleteRows("chat_conversations", "session_id", sessionIds);
        await deleteRows("swap_sessions", "id", sessionIds);
        await deleteRows("swap_requests", "id", requestIds);
        await deleteRows("swap_requests", "sender_id", [id]);
        await deleteRows("swap_requests", "receiver_id", [id]);
        await deleteRows("chat_messages", "sender_id", [id]);
        await deleteRows("chat_messages", "ai_requested_by", [id]);
        await deleteRows("user_skills", "user_id", [id]);
        await deleteRows("swap_offers", "user_id", [id]);
        await deleteRows("notifications", "user_id", [id]);
        await deleteRows("blocks", "blocker_id", [id]);
        await deleteRows("blocks", "blocked_user_id", [id]);
        await deleteRows("reports", "reporter_id", [id]);
        await deleteRows("reports", "reported_user_id", [id]);
        await deleteRows("reports", "admin_id", [id]);

        const { error: profileError } = await serviceClient.from("profiles").delete().eq("id", id);
        if (profileError) throw profileError;

        const { error: authError } = await serviceClient.auth.admin.deleteUser(id);
        if (authError) throw authError;
    } catch (error) {
        console.error("Failed to remove user data.", error);
        return NextResponse.json({ error: "Unable to remove the user and linked records." }, { status: 500 });
    }

    // The account is gone, so its email is kept as a label and the log row stays.
    const logged = await writeAdminLog({
        actor,
        action: "user_deleted",
        targetLabel: target.user?.email,
        reason: body.data.reason,
    });

    return NextResponse.json({ success: true, warning: logged ? undefined : LOG_WARNING });
}
