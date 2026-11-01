import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/server";

const serviceClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
);

async function deleteRows(table: string, column: string, ids: string[]) {
    if (!ids.length) return;
    const { error } = await serviceClient.from(table).delete().in(column, ids);
    if (error) throw error;
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const { data: adminProfile } = await serviceClient.from("profiles").select("role").eq("id", user.id).single();
    if (adminProfile?.role !== "admin") {
        return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const { id } = await context.params;
    if (id === user.id) return NextResponse.json({ error: "You cannot delete your own administrator account." }, { status: 400 });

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
        await deleteRows("admin_logs", "admin_id", [id]);
        await deleteRows("admin_logs", "target_user_id", [id]);

        const { error: profileError } = await serviceClient.from("profiles").delete().eq("id", id);
        if (profileError) throw profileError;

        const { error: authError } = await serviceClient.auth.admin.deleteUser(id);
        if (authError) throw authError;
    } catch (error) {
        console.error("Failed to remove user data.", error);
        return NextResponse.json({ error: "Unable to remove the user and linked records." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
