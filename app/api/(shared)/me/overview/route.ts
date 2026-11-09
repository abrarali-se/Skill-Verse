import { NextResponse } from "next/server";

import { loadListings } from "@/modules/peer-to-peer/server/skills";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/shared/auth/user-auth";

/** Confirmed sessions still to come, across all of this person's swaps. */
async function upcomingCount(service: ReturnType<typeof createAdminClient>, userId: string) {
  const { data: swaps } = await service.from("swap_requests").select("id").eq("status", "accepted").or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);
  if (!swaps?.length) return 0;

  const { count } = await service
    .from("swap_meetings")
    .select("id", { count: "exact", head: true })
    .in("swap_request_id", swaps.map((swap) => swap.id))
    .eq("status", "confirmed")
    .gte("starts_at", new Date().toISOString());
  return count ?? 0;
}

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const service = createAdminClient();

  try {
    const [listings, profile, pending, upcoming] = await Promise.all([
      loadListings(user.id),
      service.from("profiles").select("avatar_url, headline, bio, trust_score, avg_swap_rating, is_email_verified").eq("id", user.id).maybeSingle(),
      service.from("swap_requests").select("id", { count: "exact", head: true }).eq("receiver_id", user.id).eq("status", "pending"),
      upcomingCount(service, user.id),
    ]);

    const teaching = listings.filter((item) => item.type === "teach");
    const learning = listings.filter((item) => item.type === "learn");
    const avatarUrl = profile.data?.avatar_url;

    return NextResponse.json(
      {
        checklist: {
          // Signing in already requires a confirmed email.
          emailVerified: profile.data?.is_email_verified !== false,
          hasPhoto: Boolean(avatarUrl),
          hasAbout: Boolean(profile.data?.headline || profile.data?.bio),
          hasTeachSkill: teaching.length > 0,
          hasLearnSkill: learning.length > 0 || teaching.some((item) => item.exchange.length > 0 || item.openToAny),
          hasAvailability: listings.some((item) => item.availability.length > 0),
        },
        totals: {
          teaching: teaching.length,
          learning: learning.length,
          demand: teaching.reduce((sum, item) => sum + item.stats.demand, 0),
          pendingRequests: pending.count ?? 0,
          upcomingSessions: upcoming,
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
