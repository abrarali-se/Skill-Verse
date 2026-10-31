import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/server";

const serviceClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function GET() {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await serviceClient
        .from("profiles")
        .select("id, display_name, username, avatar_url, role")
        .eq("id", user.id)
        .single();
    if (profileError || profile?.role !== "admin") {
        return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const name = profile.display_name || user.user_metadata?.full_name || user.user_metadata?.name || profile.username || user.email || "Administrator";
    return NextResponse.json({
        id: user.id,
        name,
        email: user.email ?? "",
        avatarUrl: profile.avatar_url ?? user.user_metadata?.avatar_url ?? null,
        initials: name.split(/\s+/).map((part: string) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
    });
}
