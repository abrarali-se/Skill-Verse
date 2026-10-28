import { NextResponse } from "next/server";

import { getAdminUser } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
    if (!(await getAdminUser())) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const serviceClient = createAdminClient();

    const [{ data: profiles, error }, { data: users, error: usersError }] = await Promise.all([
        serviceClient
            .from("profiles")
            .select("id, display_name, role, is_email_verified, is_university_verified, trust_score, is_banned, created_at, updated_at")
            .order("created_at", { ascending: false }),
        serviceClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    if (error || usersError) {
        console.error("Failed to load administrator user directory.", error ?? usersError);
        return NextResponse.json({ error: "Unable to load users." }, { status: 500 });
    }

    const emails = new Map(users.users.map((authUser) => [authUser.id, authUser.email ?? ""]));
    const result = profiles.map((profile) => ({
        id: profile.id,
        name: profile.display_name,
        email: emails.get(profile.id) ?? "",
        initials: profile.display_name
            .split(/\s+/)
            .map((part: string) => part[0] ?? "")
            .join("")
            .slice(0, 2)
            .toUpperCase(),
        role: profile.role === "admin" ? "Admin" : "User",
        status: profile.is_banned ? "Suspended" : "Active",
        verified: profile.is_email_verified,
        university: profile.is_university_verified,
        trust: Number(profile.trust_score),
        joined: new Date(profile.created_at).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }),
        activity: new Date(profile.updated_at).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }),
        color: "sage",
    }));

    return NextResponse.json(result, {
        headers: { "Cache-Control": "no-store" },
    });
}
