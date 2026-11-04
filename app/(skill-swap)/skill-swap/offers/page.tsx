import { redirect } from "next/navigation";
import { createClient } from "@/lib/server";
import { OffersClient } from "./offers-client";

export default async function SkillOffersPage() {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();

    if (!data.user) redirect("/login");

    const metadata = data.user.user_metadata ?? {};
    const name = String(metadata.display_name ?? metadata.full_name ?? data.user.email?.split("@")[0] ?? "Learner");
    const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SV";

    return <OffersClient user={{ name, initials }} />;
}
