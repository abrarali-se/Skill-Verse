import { NextResponse } from "next/server";
import * as z from "zod";

import { excludedPeople, isBlockedBetween, loadPeople, pairStatuses, personSkillSets, toPostSummary } from "@/lib/swap-server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PersonProfile } from "@/lib/swaps";
import { requireUser } from "@/lib/user-auth";

const NOT_FOUND = { error: "This person isn't available." };

/** A member's public profile and live listings, as another member sees them. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const parsed = z.uuid().safeParse((await context.params).id);
  if (!parsed.success || parsed.data === user.id) return NextResponse.json(NOT_FOUND, { status: 404 });

  const id = parsed.data;
  const service = createAdminClient();

  try {
    const [excluded, blocked] = await Promise.all([excludedPeople(service, user.id), isBlockedBetween(service, user.id, id)]);
    // Blocked people still show, marked, so the user can see why they can't send a request.
    if (excluded.has(id) && !blocked) return NextResponse.json(NOT_FOUND, { status: 404 });

    const [people, { listings, names, sets }, { data: profile }, statuses] = await Promise.all([
      loadPeople(service, [id]),
      personSkillSets(service, id),
      service.from("profiles").select("bio").eq("id", id).maybeSingle(),
      pairStatuses(service, user.id),
    ]);

    const person = people.get(id);
    if (!person) return NextResponse.json(NOT_FOUND, { status: 404 });

    return NextResponse.json(
      {
        person,
        bio: profile?.bio ?? "",
        posts: listings.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((row) => toPostSummary(row, names)),
        teaches: [...sets.teach.values()],
        learns: [...sets.learn.values()],
        openToAny: sets.openToAny,
        pairStatus: statuses.get(id) ?? "none",
        blocked,
      } satisfies PersonProfile,
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load profile.", error);
    return NextResponse.json({ error: "Unable to load this profile." }, { status: 500 });
  }
}
