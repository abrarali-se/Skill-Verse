import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";

import { allowAuthRequest } from "@/lib/auth-rate-limit";
import { MAX_LISTINGS_PER_USER } from "@/lib/skills";
import { loadListings } from "@/lib/skills-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordActivity } from "@/lib/user-activity";
import { requireUser } from "@/lib/user-auth";
import { createSkillSchema, type CreateSkillInput } from "@/schemas/skills";

const NO_STORE = { "Cache-Control": "no-store" };
const NEW_SKILLS_PER_HOUR = 10;

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  try {
    return NextResponse.json(await loadListings(user.id), { headers: NO_STORE });
  } catch (error) {
    console.error("Failed to load skill listings.", error);
    return NextResponse.json({ error: "Unable to load your skills." }, { status: 500 });
  }
}

/** Finds the skill for a new listing, adding a new one to the catalog when needed. */
async function resolveSkillId(input: CreateSkillInput, userId: string) {
  const service = createAdminClient();

  if (input.skillId) {
    const { data } = await service.from("skills").select("id").eq("id", input.skillId).eq("is_active", true).maybeSingle();
    return data ? { id: data.id } : { error: "That skill is no longer available.", status: 404 };
  }

  const name = input.customName!;
  const { data: existing, error: lookupError } = await service.from("skills").select("id, name").eq("is_active", true);
  if (lookupError) throw lookupError;

  const match = existing.find((skill) => skill.name.toLowerCase() === name.toLowerCase());
  if (match) return { id: match.id };

  if (!(await allowAuthRequest(`new-skill:${userId}`, NEW_SKILLS_PER_HOUR, 3600))) {
    return { error: "You've added a lot of new skills. Please try again later.", status: 429 };
  }

  const { data: category } = await service.from("skill_categories").select("id, name").eq("id", input.categoryId!).eq("is_active", true).maybeSingle();
  if (!category) return { error: "Choose a category for this skill.", status: 400 };

  const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "skill"}-${randomBytes(3).toString("hex")}`;
  const { data: created, error } = await service
    .from("skills")
    .insert({ name, slug, category: category.name, category_id: category.id })
    .select("id")
    .single();
  if (error) throw error;

  return { id: created.id };
}

export async function POST(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = createSkillSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details and try again." }, { status: 400 });
  }

  const service = createAdminClient();

  try {
    const { count } = await service.from("user_skills").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) >= MAX_LISTINGS_PER_USER) {
      return NextResponse.json({ error: `You can list up to ${MAX_LISTINGS_PER_USER} skills.` }, { status: 400 });
    }

    const skill = await resolveSkillId(body.data, user.id);
    if ("error" in skill) return NextResponse.json({ error: skill.error }, { status: skill.status });

    const { data, error } = await service
      .from("user_skills")
      .insert({
        user_id: user.id,
        skill_id: skill.id,
        type: body.data.type,
        experience_level: body.data.level,
        years_experience: body.data.years,
        description: body.data.description || null,
        availability: body.data.availability,
        session_format: body.data.format,
        visibility: body.data.visibility,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json({ error: "You already have this skill listed in this direction." }, { status: 409 });
      }
      throw error;
    }

    await recordActivity(user.id, "Skills", "Created skill offer", `Added a ${body.data.type === "teach" ? "teaching" : "learning"} skill listing.`);
    return NextResponse.json({ id: data.id }, { status: 201 });
  } catch (error) {
    console.error("Failed to create skill listing.", error);
    return NextResponse.json({ error: "Unable to add this skill." }, { status: 500 });
  }
}
