import { NextResponse } from "next/server";
import * as z from "zod";

import { loadListings } from "@/lib/skills-server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireUser } from "@/lib/user-auth";
import { updateSkillSchema } from "@/schemas/skills";

type Context = { params: Promise<{ id: string }> };

const NOT_FOUND = { error: "This skill wasn't found." };

async function listingId(context: Context) {
  const parsed = z.uuid().safeParse((await context.params).id);
  return parsed.success ? parsed.data : null;
}

export async function GET(_request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await listingId(context);
  if (!id) return NextResponse.json(NOT_FOUND, { status: 404 });

  try {
    const listing = (await loadListings(user.id)).find((item) => item.id === id);
    if (!listing) return NextResponse.json(NOT_FOUND, { status: 404 });

    return NextResponse.json(listing, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load skill listing.", error);
    return NextResponse.json({ error: "Unable to load this skill." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await listingId(context);
  if (!id) return NextResponse.json(NOT_FOUND, { status: 404 });

  const body = updateSkillSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check the details and try again." }, { status: 400 });
  }

  const { level, years, description, availability, format, visibility } = body.data;
  const { data, error } = await createAdminClient()
    .from("user_skills")
    .update({
      updated_at: new Date().toISOString(),
      ...(level !== undefined && { experience_level: level }),
      ...(years !== undefined && { years_experience: years }),
      ...(description !== undefined && { description: description || null }),
      ...(availability !== undefined && { availability }),
      ...(format !== undefined && { session_format: format }),
      ...(visibility !== undefined && { visibility }),
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to update skill listing.", error);
    return NextResponse.json({ error: "Unable to save this skill." }, { status: 500 });
  }

  return data ? NextResponse.json({ success: true }) : NextResponse.json(NOT_FOUND, { status: 404 });
}

export async function DELETE(_request: Request, context: Context) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const id = await listingId(context);
  if (!id) return NextResponse.json(NOT_FOUND, { status: 404 });

  const { data, error } = await createAdminClient()
    .from("user_skills")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Failed to delete skill listing.", error);
    return NextResponse.json({ error: "Unable to remove this skill." }, { status: 500 });
  }

  return data ? NextResponse.json({ success: true }) : NextResponse.json(NOT_FOUND, { status: 404 });
}
