import type { NotificationKind } from "@/app/(admin)/_components/sample-data";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Attempts notification delivery without failing the admin action that triggered it.
 * Insert errors and thrown failures are logged, then swallowed; callers must not rely on delivery.
 */
export async function createAdminNotification({
  kind,
  title,
  detail,
  href,
}: {
  kind: NotificationKind;
  title: string;
  detail: string;
  href: string;
}): Promise<void> {
  try {
    const { error } = await createAdminClient().from("admin_notifications").insert({
      kind,
      title,
      detail,
      href,
    });

    if (error) console.error("Failed to create admin notification.", error);
  } catch (error) {
    console.error("Failed to create admin notification.", error);
  }
}
