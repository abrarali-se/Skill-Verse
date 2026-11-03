import type { AdminActor } from "@/lib/admin-auth";
import type { AuditAction } from "@/lib/admin-permissions";
import { createAdminClient } from "@/lib/supabase/admin";

interface AdminLogEntry {
  actor: AdminActor;
  action: AuditAction;
  targetUserId?: string | null;
  targetLabel?: string | null;
  reason?: string | null;
}

/** Records an admin action. Returns false if it couldn't be saved, so the route can warn. */
export async function writeAdminLog({ actor, action, targetUserId, targetLabel, reason }: AdminLogEntry) {
  const { error } = await createAdminClient().from("admin_logs").insert({
    admin_id: actor.user.id,
    action,
    target_type: "user",
    target_user_id: targetUserId ?? null,
    target_label: targetLabel ?? null,
    reason: reason ?? null,
  });

  if (error) {
    console.error("Failed to write admin log.", error);
    return false;
  }

  return true;
}

export const LOG_WARNING = "The action worked, but it couldn't be added to the audit log.";
