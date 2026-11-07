import type { NotificationKind } from "@/app/(admin)/_components/sample-data";

import { createAdminClient } from "@/lib/supabase/admin";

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
