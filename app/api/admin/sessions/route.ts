import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { AdminSession, AdminSessionState } from "@/modules/admin/lib/api-types";
import { requireAdmin } from "@/modules/admin/server/admin-auth";

/** A confirmed session this long past its end, and never marked complete, counts as missed. */
const MISSED_AFTER_MS = 24 * 60 * 60 * 1000;

function stateOf(status: string, startsAt: string, minutes: number, now: number): AdminSessionState {
  if (status === "completed") return "completed";
  if (status === "cancelled" || status === "declined") return "cancelled";
  if (status === "proposed") return "requested";
  const start = Date.parse(startsAt);
  const end = start + minutes * 60_000;
  if (now >= start && now <= end) return "live";
  if (now > end + MISSED_AFTER_MS) return "missed";
  return "upcoming";
}

/** Every swap session (scheduled lesson) between members, newest first, with its live state. */
export async function GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const service = createAdminClient();
  const { data, error } = await service
    .from("swap_meetings")
    .select("id, swap_request_id, proposed_by, teacher_id, topic, starts_at, minutes, note, status, completed_at, created_at")
    .order("starts_at", { ascending: false })
    .limit(500);
  if (error) {
    console.error("Failed to load sessions for admin.", error.code, error.message);
    return NextResponse.json({ error: "Unable to load sessions." }, { status: 500 });
  }

  const rows = data ?? [];
  const swapIds = [...new Set(rows.map((row) => row.swap_request_id as string))];
  const { data: swaps } = swapIds.length ? await service.from("swap_requests").select("id, sender_id, receiver_id").in("id", swapIds) : { data: [] };
  const peopleIds = [...new Set((swaps ?? []).flatMap((swap) => [swap.sender_id as string, swap.receiver_id as string]))];
  const { data: profiles } = peopleIds.length ? await service.from("profiles").select("id, display_name, full_name").in("id", peopleIds) : { data: [] };
  const nameOf = (id: string) => {
    const profile = (profiles ?? []).find((item) => item.id === id);
    return profile?.display_name || profile?.full_name || "Removed account";
  };

  const now = Date.now();
  const sessions = rows.flatMap((row): AdminSession[] => {
    const swap = (swaps ?? []).find((item) => item.id === row.swap_request_id);
    if (!swap) return [];
    const teacherId = row.teacher_id as string;
    const learnerId = teacherId === swap.sender_id ? (swap.receiver_id as string) : (swap.sender_id as string);
    return [
      {
        id: row.id as string,
        topic: row.topic as string,
        startsAt: row.starts_at as string,
        minutes: row.minutes as number,
        status: row.status as string,
        state: stateOf(row.status as string, row.starts_at as string, row.minutes as number, now),
        note: (row.note as string | null) ?? null,
        teacher: { id: teacherId, name: nameOf(teacherId) },
        learner: { id: learnerId, name: nameOf(learnerId) },
        proposedBy: nameOf(row.proposed_by as string),
        createdAt: row.created_at as string,
        completedAt: (row.completed_at as string | null) ?? null,
      },
    ];
  });

  return NextResponse.json(sessions, { headers: { "Cache-Control": "no-store" } });
}
