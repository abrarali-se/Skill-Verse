import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/server";

const serviceClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function PATCH(request: Request) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const { data: adminProfile, error: adminError } = await serviceClient.from("profiles").select("role").eq("id", user.id).single();
    if (adminError || adminProfile?.role !== "admin") {
        return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const body = await request.json() as { userId?: string; status?: "Active" | "Suspended" };
    if (!body.userId || !body.status) {
        return NextResponse.json({ error: "A user ID and status are required." }, { status: 400 });
    }

    const isBanned = body.status === "Suspended";
    const { error: authError } = await serviceClient.auth.admin.updateUserById(body.userId, {
        ban_duration: isBanned ? "876000h" : "none",
    });
    if (authError) {
        console.error("Failed to update Supabase Auth user status.", authError);
        return NextResponse.json({ error: "Unable to update authentication status." }, { status: 500 });
    }

    const { error: profileError } = await serviceClient.from("profiles").update({ is_banned: isBanned }).eq("id", body.userId);
    if (profileError) {
        console.error("Failed to update profile status.", profileError);
        return NextResponse.json({ error: "Authentication status changed, but profile status failed to update." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
