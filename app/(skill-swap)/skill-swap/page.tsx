import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";
import { DashboardClient } from "./dashboard-client";

export default async function SkillSwapPage() {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();

    if (!data.user) redirect("/login");

    const { data: profile } = await supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", data.user.id)
        .maybeSingle();
    const metadata = data.user.user_metadata ?? {};
    const name = String(metadata.display_name ?? metadata.full_name ?? data.user.email?.split("@")[0] ?? "Learner");
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SV";

    return (
        <DashboardClient
            user={{
                name,
                email: data.user.email ?? "",
                initials,
                avatarUrl: profile?.avatar_url ?? metadata.avatar_url ?? null,
                profileComplete: Boolean(metadata.profile_completed),
            }}
        />
    );
}
