import { NextResponse } from "next/server";
import * as z from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { recordActivity } from "@/shared/activity/user-activity";
import { requireUser } from "@/shared/auth/user-auth";
import { profileSchema } from "@/shared/account/schemas";

const UPLOAD_HOST = /^https:\/\/([a-z0-9-]+\.ufs\.sh|utfs\.io)\//i;
const avatarSchema = z.object({ avatarUrl: z.string().url().regex(UPLOAD_HOST).nullable() });

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = profileSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Please check your details." }, { status: 400 });
  }

  const { name, username, headline, location, bio } = body.data;
  const service = createAdminClient();
  const { error } = await service
    .from("profiles")
    .update({ display_name: name, username, headline: headline || null, location: location || null, bio: bio || null })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    console.error("Failed to update profile.", error);
    return NextResponse.json({ error: "Unable to save your profile." }, { status: 500 });
  }

  await service.auth.admin.updateUserById(user.id, {
    user_metadata: { display_name: name, username, profile_completed: true },
  });
  await recordActivity(user.id, "Account", "Updated profile", "Updated profile details.");

  return NextResponse.json({ success: true });
}

/** Sets the photo from a finished upload, or removes it with null. */
export async function PUT(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const body = avatarSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "That photo couldn't be used." }, { status: 400 });

  const service = createAdminClient();
  const { error } = await service.from("profiles").update({ avatar_url: body.data.avatarUrl }).eq("id", user.id);

  if (error) {
    console.error("Failed to update photo.", error);
    return NextResponse.json({ error: "Unable to save your photo." }, { status: 500 });
  }

  await service.auth.admin.updateUserById(user.id, { user_metadata: { avatar_url: body.data.avatarUrl } });
  await recordActivity(user.id, "Account", "Updated profile photo", body.data.avatarUrl ? "Added a profile photo." : "Removed the profile photo.");

  return NextResponse.json({ success: true });
}
