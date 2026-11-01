import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/server";

const serviceClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function POST(request: Request) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const { data: adminProfile } = await serviceClient.from("profiles").select("role").eq("id", user.id).single();
    if (adminProfile?.role !== "admin") {
        return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    }

    const body = await request.json() as { userId?: string };
    if (!body.userId) return NextResponse.json({ error: "A user ID is required." }, { status: 400 });

    const { error } = await serviceClient.auth.admin.signOut(body.userId, "global");
    if (error) {
        console.error("Failed to reset user sessions.", error);
        return NextResponse.json({ error: "Unable to reset user sessions." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
}
