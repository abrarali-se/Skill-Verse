import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
    const actor = await requireAdmin("viewer");
    if (actor instanceof NextResponse) return actor;

    const { user, access } = actor;
    const { data: profile, error } = await createAdminClient()
        .from("profiles")
        .select("display_name, username, avatar_url")
        .eq("id", user.id)
        .single();
    if (error) return NextResponse.json({ error: "Unable to load administrator profile." }, { status: 500 });

    const name = profile.display_name || user.user_metadata?.full_name || user.user_metadata?.name || profile.username || user.email || "Administrator";
    return NextResponse.json({
        id: user.id,
        name,
        email: user.email ?? "",
        avatarUrl: profile.avatar_url ?? user.user_metadata?.avatar_url ?? null,
        initials: name.split(/\s+/).map((part: string) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
        access,
    });
}
