import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/server";

const serviceClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
);

const rootAdminEmail = (process.env.ROOT_ADMIN_EMAIL || "abrarali.se@gmail.com").toLowerCase();

async function getAdminActor() {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };

    const { data: profile, error: profileError } = await serviceClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
    if (profileError || profile?.role !== "admin") {
        return { error: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
    }
    return { user };
}

async function listAuthUsers() {
    const { data, error } = await serviceClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) throw error;
    return data.users;
}

export async function GET() {
    const actor = await getAdminActor();
    if ("error" in actor) return actor.error;

    const [{ data: profiles, error: profilesError }, authUsers] = await Promise.all([
        serviceClient.from("profiles").select("id, display_name, username, avatar_url, role"),
        listAuthUsers(),
    ]);
    if (profilesError) {
        console.error("Failed to load administrator profiles.", profilesError);
        return NextResponse.json({ error: "Unable to load administrators." }, { status: 500 });
    }

    const authById = new Map(authUsers.map((user) => [user.id, user]));
    return NextResponse.json(profiles
        .filter((profile) => profile.role === "admin")
        .map((profile) => {
            const authUser = authById.get(profile.id);
            const name = profile.display_name || authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || profile.username || authUser?.email || "Administrator";
            return {
                id: profile.id,
                name,
                email: authUser?.email ?? "",
                avatarUrl: profile.avatar_url ?? authUser?.user_metadata?.avatar_url ?? null,
                initials: name.split(/\s+/).map((part: string) => part[0] ?? "").join("").slice(0, 2).toUpperCase(),
                isRoot: authUser?.email?.toLowerCase() === rootAdminEmail,
            };
        }));
}

export async function POST(request: Request) {
    const actor = await getAdminActor();
    if ("error" in actor) return actor.error;

    const body = await request.json() as { email?: string };
    const email = body.email?.trim().toLowerCase();
    if (!email) return NextResponse.json({ error: "An account email is required." }, { status: 400 });

    const authUsers = await listAuthUsers();
    const target = authUsers.find((user) => user.email?.toLowerCase() === email);
    if (!target) return NextResponse.json({ error: "No Supabase user was found with that email." }, { status: 404 });
    if (!target.email_confirmed_at) {
        return NextResponse.json({ error: "Only users with a verified email can become administrators." }, { status: 400 });
    }

    const { data: targetProfile, error: targetProfileError } = await serviceClient
        .from("profiles")
        .select("role")
        .eq("id", target.id)
        .single();
    if (targetProfileError || !targetProfile) {
        return NextResponse.json({ error: "The selected user profile could not be found." }, { status: 404 });
    }
    if (targetProfile.role === "admin") {
        return NextResponse.json({ error: "This user is already an administrator." }, { status: 409 });
    }

    const { data: updated, error } = await serviceClient
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", target.id)
        .select("id")
        .single();
    if (error || !updated) {
        console.error("Failed to promote user to administrator.", error);
        return NextResponse.json({ error: "Unable to add administrator." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}

export async function PATCH(request: Request) {
    const actor = await getAdminActor();
    if ("error" in actor) return actor.error;

    const body = await request.json() as { userId?: string };
    if (!body.userId) return NextResponse.json({ error: "An administrator ID is required." }, { status: 400 });

    const { data: targetAuthUser, error: targetError } = await serviceClient.auth.admin.getUserById(body.userId);
    if (targetError || !targetAuthUser.user) return NextResponse.json({ error: "Administrator account was not found." }, { status: 404 });
    if (targetAuthUser.user.email?.toLowerCase() === rootAdminEmail) {
        return NextResponse.json({ error: "The root administrator is protected and cannot be removed." }, { status: 400 });
    }

    const { error } = await serviceClient.from("profiles").update({ role: "user" }).eq("id", body.userId);
    if (error) {
        console.error("Failed to demote administrator.", error);
        return NextResponse.json({ error: "Unable to remove administrator access." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
