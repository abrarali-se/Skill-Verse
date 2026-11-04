import type { SessionFormat, SkillAvailability, SkillLevel, SkillListing, SkillType, SkillVisibility } from "@/lib/skills";
import { createAdminClient } from "@/lib/supabase/admin";

interface ListingRow {
  id: string;
  type: SkillType;
  skill_id: string;
  experience_level: SkillLevel;
  years_experience: number | null;
  description: string | null;
  availability: SkillAvailability[];
  session_format: SessionFormat;
  visibility: SkillVisibility;
  view_count: number;
  created_at: string;
  updated_at: string;
  skills: { name: string; category: string } | null;
}

const LISTING_COLUMNS =
  "id, type, skill_id, experience_level, years_experience, description, availability, session_format, visibility, view_count, created_at, updated_at, skills(name, category)";

/** Loads one person's listings, with what's happening around each of them. */
export async function loadListings(userId: string): Promise<SkillListing[]> {
  const service = createAdminClient();
  const { data, error } = await service
    .from("user_skills")
    .select(LISTING_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  const rows = (data ?? []) as unknown as ListingRow[];
  if (rows.length === 0) return [];

  const involved = `sender_id.eq.${userId},receiver_id.eq.${userId}`;
  const [others, requests, sessions] = await Promise.all([
    service
      .from("user_skills")
      .select("skill_id, type")
      .in("skill_id", rows.map((row) => row.skill_id))
      .neq("user_id", userId)
      .eq("visibility", "public"),
    service.from("swap_requests").select("sender_id, sender_teach_skill_id, sender_learn_skill_id").or(involved),
    service
      .from("swap_sessions")
      .select("user_a_id, user_a_teach_skill_id, user_b_teach_skill_id")
      .or(`user_a_id.eq.${userId},user_b_id.eq.${userId}`),
  ]);

  const failure = others.error ?? requests.error ?? sessions.error;
  if (failure) throw failure;

  return rows.map((row) => {
    const teaching = row.type === "teach";
    const opposite = teaching ? "learn" : "teach";

    return {
      id: row.id,
      type: row.type,
      skillId: row.skill_id,
      skillName: row.skills?.name ?? "Unknown skill",
      category: row.skills?.category ?? "",
      level: row.experience_level,
      years: row.years_experience,
      description: row.description ?? "",
      availability: row.availability,
      format: row.session_format,
      visibility: row.visibility,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      stats: {
        views: row.view_count,
        demand: (others.data ?? []).filter((other) => other.skill_id === row.skill_id && other.type === opposite).length,
        // A request's skills are written from the sender's side, so the receiver's are swapped.
        requests: (requests.data ?? []).filter((request) => {
          const sent = request.sender_id === userId;
          const skill = sent === teaching ? request.sender_teach_skill_id : request.sender_learn_skill_id;
          return skill === row.skill_id;
        }).length,
        sessions: (sessions.data ?? []).filter((session) => {
          const isA = session.user_a_id === userId;
          const skill = isA === teaching ? session.user_a_teach_skill_id : session.user_b_teach_skill_id;
          return skill === row.skill_id;
        }).length,
      },
    };
  });
}
