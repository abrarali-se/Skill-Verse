import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/admin-auth";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_ROWS = 200;

export async function GET() {
  const actor = await requireAdmin("viewer");
  if (actor instanceof NextResponse) return actor;

  const service = createAdminClient();
  const [{ data: logs, error }, { data: users, error: usersError }] = await Promise.all([
    service
      .from("admin_logs")
      .select("id, action, reason, admin_id, target_user_id, target_label, created_at")
      .order("created_at", { ascending: false })
      .limit(MAX_ROWS),
    service.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  if (error || usersError) {
    console.error("Failed to load audit log.", error ?? usersError);
    return NextResponse.json({ error: "Unable to load the audit log." }, { status: 500 });
  }

  const nameFor = (id: string | null) => {
    const user = users.users.find((item) => item.id === id);
    return user ? user.user_metadata?.display_name || user.user_metadata?.full_name || user.email || null : null;
  };

  return NextResponse.json(
    logs.map((log) => ({
      id: log.id,
      action: log.action,
      reason: log.reason,
      actor: nameFor(log.admin_id) ?? "Removed administrator",
      target: nameFor(log.target_user_id) ?? log.target_label ?? "Removed account",
      createdAt: log.created_at,
    })),
    { headers: { "Cache-Control": "no-store" } },
  );
}
