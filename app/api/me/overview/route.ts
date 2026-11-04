import { NextResponse } from "next/server";

import { loadListings } from "@/lib/skills-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/user-auth";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();

  try {
    const [listings, profile, pending, upcoming] = await Promise.all([
      loadListings(user.id),
      service.from("profiles").select("avatar_url, headline, bio, trust_score, avg_swap_rating").eq("id", user.id).maybeSingle(),
      service.from("swap_requests").select("id", { count: "exact", head: true }).eq("receiver_id", user.id).eq("status", "pending"),
      service
        .from("swap_sessions")
        .select("id", { count: "exact", head: true })
        .or(`user_a_id.eq.${user.id},user_b_id.eq.${user.id}`)
        .gte("scheduled_at", new Date().toISOString()),
    ]);

    const teaching = listings.filter((item) => item.type === "teach");
    const learning = listings.filter((item) => item.type === "learn");
    const avatarUrl = profile.data?.avatar_url ?? user.user_metadata?.avatar_url;

    return NextResponse.json(
      {
        checklist: {
          emailVerified: Boolean(user.email_confirmed_at),
          hasPhoto: Boolean(avatarUrl),
          hasAbout: Boolean(profile.data?.headline || profile.data?.bio),
          hasTeachSkill: teaching.length > 0,
          hasLearnSkill: learning.length > 0,
          hasAvailability: listings.some((item) => item.availability.length > 0),
        },
        totals: {
          teaching: teaching.length,
          learning: learning.length,
          demand: teaching.reduce((sum, item) => sum + item.stats.demand, 0),
          pendingRequests: pending.count ?? 0,
          upcomingSessions: upcoming.count ?? 0,
          trust: Number(profile.data?.trust_score ?? 0),
        },
        listings: listings.slice(0, 5),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load dashboard.", error);
    return NextResponse.json({ error: "Unable to load your dashboard." }, { status: 500 });
  }
}
