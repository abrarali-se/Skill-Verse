import { NextResponse } from "next/server";
import * as z from "zod";

import { skillNameMap } from "@/modules/peer-to-peer/server/skills";
import { excludedPeople, liveListings, loadPeople, toPostSummary, type LiveListing } from "@/modules/peer-to-peer/server/matching";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ExploreItem } from "@/modules/peer-to-peer/lib/swaps";
import { requireUser } from "@/shared/auth/user-auth";

const PAGE_SIZE = 24;

const querySchema = z.object({
  type: z.enum(["all", "teach", "learn"]).default("all"),
  q: z.string().trim().max(60).default(""),
  category: z.string().trim().max(60).default(""),
  level: z.enum(["", "beginner", "intermediate", "advanced", "expert"]).default(""),
  availability: z.enum(["", "weekdays", "weeknights", "weekends", "flexible"]).default(""),
  page: z.coerce.number().int().min(0).max(50).default(0),
});

/** The feed of other people's active offers (teach) and requests (learn). */
export async function GET(request: Request) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const params = querySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!params.success) return NextResponse.json({ error: "Those filters aren't valid." }, { status: 400 });

  const { type, q, category, level, availability, page } = params.data;
  const service = createAdminClient();

  try {
    const excluded = await excludedPeople(service, user.id);
    let query = liveListings(service).order("created_at", { ascending: false });

    if (type !== "all") query = query.eq("type", type);
    if (q) query = query.ilike("skills.name", `%${q.replace(/[%_\\]/g, "\\$&")}%`);
    if (category) query = query.eq("skills.category", category);
    if (level) query = query.eq("experience_level", level);
    if (availability) query = query.contains("availability", [availability]);
    if (excluded.size) query = query.not("user_id", "in", `(${[...excluded].join(",")})`);

    const { data, error } = await query.range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
    if (error) throw error;

    const rows = (data ?? []) as unknown as LiveListing[];
    const pageRows = rows.slice(0, PAGE_SIZE);
    const [people, names] = await Promise.all([
      loadPeople(service, [...new Set(pageRows.map((row) => row.user_id))]),
      skillNameMap([...new Set(pageRows.flatMap((row) => row.exchange_skill_ids))]),
    ]);

    const items: ExploreItem[] = pageRows.flatMap((row) => {
      const person = people.get(row.user_id);
      if (!person) return [];

      return [{
        ...toPostSummary(row, names),
        description: row.description ?? "",
        years: row.years_experience,
        format: row.session_format,
        createdAt: row.created_at,
        person,
      }];
    });

    return NextResponse.json({ items, hasMore: rows.length > PAGE_SIZE }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load the explore feed.", error);
    return NextResponse.json({ error: "Unable to load offers and requests." }, { status: 500 });
  }
}
