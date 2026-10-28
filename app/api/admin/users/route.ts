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
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profileError) {
        console.error("Failed to verify admin profile.", profileError);
        return NextResponse.json({ error: "Unable to verify administrator access." }, { status: 500 });
    }

    if (profile.role !== "admin") {
        return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const [{ data: profiles, error }, { data: skills, error: skillsError }, { data: sessions, error: sessionsError }, { data: users, error: usersError }] = await Promise.all([
        serviceClient
            .from("profiles")
            .select("id, username, display_name, bio, avatar_url, university_email, role, is_email_verified, is_university_verified, trust_score, is_banned, created_at, updated_at")
            .order("created_at", { ascending: false }),
        serviceClient.from("user_skills").select("user_id"),
        serviceClient.from("swap_sessions").select("user_a_id, user_b_id"),
        serviceClient.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    if (error || skillsError || sessionsError || usersError) {
        console.error("Failed to load administrator user directory.", error ?? skillsError ?? sessionsError ?? usersError);
        return NextResponse.json({ error: "Unable to load users." }, { status: 500 });
    }

    const skillCounts = new Map<string, number>();
    for (const skill of skills) skillCounts.set(skill.user_id, (skillCounts.get(skill.user_id) ?? 0) + 1);
    const sessionCounts = new Map<string, number>();
    for (const session of sessions) {
        sessionCounts.set(session.user_a_id, (sessionCounts.get(session.user_a_id) ?? 0) + 1);
        sessionCounts.set(session.user_b_id, (sessionCounts.get(session.user_b_id) ?? 0) + 1);
    }
    const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
    const result = users.users.map((authUser) => {
        const profile = profileById.get(authUser.id);
        const name = profile?.display_name || authUser.user_metadata?.full_name || authUser.user_metadata?.name || "Unnamed user";
        const filledFields = [
            Boolean(profile?.avatar_url),
            Boolean(name !== "Unnamed user"),
            Boolean(authUser.email),
            Boolean(profile?.bio),
            Boolean(profile?.university_email || profile?.is_university_verified),
            (skillCounts.get(authUser.id) ?? 0) > 0,
        ].filter(Boolean).length;
        const profileCompletion = Math.round((filledFields / 6) * 10) * 10;

        return {
        id: authUser.id,
        name,
        email: authUser.email ?? "",
        initials: name
            .split(/\s+/)
            .map((part: string) => part[0] ?? "")
            .join("")
            .slice(0, 2)
            .toUpperCase(),
        role: profile?.role === "admin" ? "Admin" : "User",
        status: profile?.is_banned ? "Suspended" : "Active",
        verified: Boolean(authUser.email_confirmed_at),
        profileCompletion,
        university: Boolean(profile?.university_email || profile?.is_university_verified),
        trust: Number(profile?.trust_score ?? 0),
        trustBreakdown: {
            skillSwaps: sessionCounts.get(authUser.id) ?? 0,
            mentoring: null,
            projects: null,
            aiLearning: null,
        },
        joined: new Date(profile?.created_at ?? authUser.created_at).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }),
        activity: new Date(profile?.updated_at ?? authUser.last_sign_in_at ?? authUser.created_at).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }),
        color: "sage",
        };
    });

    return NextResponse.json(result);
}
